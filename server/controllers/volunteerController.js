import Report from '../models/Report.js';
import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getPageInfo, getPagination } from '../utils/pagination.js';
import { serializeReport } from '../services/reportService.js';

export function buildAssignedReportFilter(query, volunteerId) {
  if (query.status === 'rejected') {
    throw new AppError('Volunteers cannot access rejected reports', 403, 'FORBIDDEN');
  }
  return {
    assignedVolunteer: volunteerId,
    status: query.status || { $ne: 'rejected' },
  };
}

export const updateVolunteerProfile = asyncHandler(async (request, response) => {
  const user = request.user;
  user.volunteerProfile = request.validatedBody;
  await user.save();
  response.json({
    success: true,
    data: {
      volunteerProfile: user.volunteerProfile,
    },
  });
});

export const listAvailableVolunteers = asyncHandler(async (request, response) => {
  const { page, limit, skip } = getPagination(
    request.validatedQuery.page,
    request.validatedQuery.limit,
  );
  const filter = {
    role: 'volunteer',
    isActive: true,
    isEmailVerified: true,
    'volunteerProfile.isAvailable': true,
  };
  const [volunteers, total] = await Promise.all([
    User.find(filter)
      .select('name volunteerProfile.serviceAreas volunteerProfile.bio')
      .sort({ name: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    User.countDocuments(filter),
  ]);
  response.json({
    success: true,
    data: {
      items: volunteers,
      pagination: getPageInfo(total, page, limit),
    },
  });
});

export const listAssignedReports = asyncHandler(async (request, response) => {
  const { page, limit, skip } = getPagination(
    request.validatedQuery.page,
    request.validatedQuery.limit,
  );
  const filter = buildAssignedReportFilter(request.validatedQuery, request.user._id);
  const [reports, total] = await Promise.all([
    Report.find(filter).sort({ urgency: -1, createdAt: -1 }).skip(skip).limit(limit).lean(),
    Report.countDocuments(filter),
  ]);

  response.json({
    success: true,
    data: {
      items: reports.map((report) => serializeReport(report, request.user)),
      pagination: getPageInfo(total, page, limit),
    },
  });
});

export const ensureAssignedVolunteer = async (request, _response, next) => {
  const report = await Report.findById(request.validatedParams.id).select('assignedVolunteer');
  if (!report) {
    next(new AppError('Report not found', 404, 'REPORT_NOT_FOUND'));
    return;
  }
  if (
    request.user.role !== 'admin' &&
    report.assignedVolunteer?.toString() !== request.user.id
  ) {
    next(new AppError('This report is not assigned to you', 403, 'FORBIDDEN'));
    return;
  }
  request.assignedReport = report;
  next();
};

export const ensureVolunteerAccount = async (request, _response, next) => {
  if (request.user.role !== 'volunteer' && request.user.role !== 'admin') {
    next(new AppError('A volunteer account is required', 403, 'FORBIDDEN'));
    return;
  }
  next();
};
