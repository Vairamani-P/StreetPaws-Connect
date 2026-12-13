import Report from '../models/Report.js';
import ReportStatusHistory from '../models/ReportStatusHistory.js';
import AppError from '../utils/AppError.js';
import { getPageInfo, getPagination } from '../utils/pagination.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildReportFilter(query, { includeRejected = false, reporter } = {}) {
  const filter = {};
  if (reporter) filter.reporter = reporter;
  if (!includeRejected) filter.status = { $ne: 'rejected' };
  if (query.status) {
    if (query.status === 'rejected' && !includeRejected) {
      throw new AppError('You are not allowed to view rejected reports', 403, 'FORBIDDEN');
    }
    filter.status = query.status;
  }
  if (query.urgency) filter.urgency = query.urgency;
  if (query.category) filter.category = query.category;
  if (query.search) {
    const search = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [
      { title: search },
      { description: search },
      { address: search },
    ];
  }
  if (query.latitude !== undefined && query.longitude !== undefined) {
    filter.location = {
      $geoWithin: {
        $centerSphere: [
          [query.longitude, query.latitude],
          query.radiusKm / 6378.1,
        ],
      },
    };
  }
  return filter;
}

function isPrivilegedViewer(report, viewer) {
  return Boolean(
    viewer &&
      (viewer.role === 'admin' ||
        (report.reporter && report.reporter.toString() === viewer.id) ||
        (viewer.role === 'volunteer' &&
          report.assignedVolunteer?.toString() === viewer.id)),
  );
}

export function serializeReport(report, viewer) {
  const output = typeof report.toObject === 'function' ? report.toObject() : { ...report };
  const mayViewPrivate = isPrivilegedViewer(output, viewer);

  if (!mayViewPrivate) {
    delete output.reporter;
    delete output.address;
    if (!output.isPublicLocation || !output.location?.coordinates) {
      output.location = null;
    } else {
      output.location = {
        ...output.location,
        coordinates: output.location.coordinates.map(
          (coordinate) => Math.round(coordinate * 100) / 100,
        ),
      };
    }
  }

  delete output.__v;
  return output;
}

export async function listReports(query, viewer) {
  const { page, limit, skip } = getPagination(query.page, query.limit);
  const filter = buildReportFilter(query, { includeRejected: viewer?.role === 'admin' });
  const reportQuery = Report.find(filter).sort({ createdAt: -1 });
  if (viewer?.role === 'admin') reportQuery.populate('assignedVolunteer', 'name');
  const [reports, total] = await Promise.all([
    reportQuery.skip(skip).limit(limit).lean(),
    Report.countDocuments(filter),
  ]);
  return {
    items: reports.map((report) => serializeReport(report, viewer)),
    pagination: getPageInfo(total, page, limit),
  };
}

export async function listUserReports(query, userId) {
  const { page, limit, skip } = getPagination(query.page, query.limit);
  const filter = buildReportFilter(query, { includeRejected: true, reporter: userId });
  const [reports, total] = await Promise.all([
    Report.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Report.countDocuments(filter),
  ]);
  return {
    items: reports.map((report) => serializeReport(report, { id: userId })),
    pagination: getPageInfo(total, page, limit),
  };
}

export async function getReportDetails(id, viewer) {
  const report = await Report.findById(id).lean();
  if (!report || (report.status === 'rejected' && viewer?.role !== 'admin')) {
    throw new AppError('Report not found', 404, 'REPORT_NOT_FOUND');
  }

  const history = await ReportStatusHistory.find({ report: report._id })
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  const mayViewPrivate = isPrivilegedViewer(report, viewer);

  return {
    report: serializeReport(report, viewer),
    history: history.map((entry) => {
      if (mayViewPrivate) return entry;
      return {
        newStatus: entry.newStatus,
        previousStatus: entry.previousStatus,
        createdAt: entry.createdAt,
      };
    }),
  };
}
