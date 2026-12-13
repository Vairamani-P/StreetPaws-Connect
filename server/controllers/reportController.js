import Report from '../models/Report.js';
import ReportStatusHistory from '../models/ReportStatusHistory.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import {
  getReportDetails,
  listReports,
  listUserReports,
  serializeReport,
} from '../services/reportService.js';
import { deleteImage } from '../services/storageService.js';
import { assertReportTransition } from '../services/workflowService.js';
import { recordAudit } from '../services/auditService.js';

export const createReport = asyncHandler(async (request, response) => {
  const report = new Report({
    ...request.validatedBody,
    reporter: request.user?._id || null,
  });
  await report.save();

  try {
    await ReportStatusHistory.create({
      report: report._id,
      previousStatus: null,
      newStatus: report.status,
      changedBy: request.user?._id || null,
      actorType: request.user ? 'user' : 'system',
      note: 'Report submitted',
    });
  } catch (error) {
    await Report.deleteOne({ _id: report._id });
    throw error;
  }

  response.status(201).json({
    success: true,
    data: { report: serializeReport(report, request.user) },
  });
});

export const getReports = asyncHandler(async (request, response) => {
  const result = await listReports(request.validatedQuery, request.user);
  response.json({ success: true, data: result });
});

export const getMyReports = asyncHandler(async (request, response) => {
  const result = await listUserReports(request.validatedQuery, request.user.id);
  response.json({ success: true, data: result });
});

export const getReport = asyncHandler(async (request, response) => {
  const result = await getReportDetails(request.validatedParams.id, request.user);
  response.json({ success: true, data: result });
});

export const updateReport = asyncHandler(async (request, response) => {
  const report = await Report.findById(request.validatedParams.id);
  if (!report || (report.reporter?.toString() !== request.user.id && request.user.role !== 'admin')) {
    throw new AppError('Report not found', 404, 'REPORT_NOT_FOUND');
  }

  Object.assign(report, request.validatedBody);
  await report.save();
  response.json({
    success: true,
    data: { report: serializeReport(report, request.user) },
  });
});

export const deleteReport = asyncHandler(async (request, response) => {
  const report = await Report.findById(request.validatedParams.id);
  if (!report || (report.reporter?.toString() !== request.user.id && request.user.role !== 'admin')) {
    throw new AppError('Report not found', 404, 'REPORT_NOT_FOUND');
  }
  if (request.user.role !== 'admin' && report.status !== 'new') {
    throw new AppError('Only new reports can be deleted by their reporter', 409, 'REPORT_NOT_DELETABLE');
  }

  await Promise.all(report.images.map((image) => deleteImage(image)));
  await Promise.all([
    Report.deleteOne({ _id: report._id }),
    ReportStatusHistory.deleteMany({ report: report._id }),
  ]);
  response.json({ success: true, message: 'Report deleted successfully' });
});

export const updateReportStatus = asyncHandler(async (request, response) => {
  const report = await Report.findById(request.validatedParams.id);
  if (!report) throw new AppError('Report not found', 404, 'REPORT_NOT_FOUND');
  if (
    request.user.role === 'volunteer' &&
    report.assignedVolunteer?.toString() !== request.user.id
  ) {
    throw new AppError('This report is not assigned to you', 403, 'FORBIDDEN');
  }
  if (report.status === request.validatedBody.status) {
    throw new AppError('Report already has this status', 409, 'STATUS_UNCHANGED');
  }

  const previousStatus = report.status;
  const previousVolunteer = report.assignedVolunteer;
  const nextStatus = request.validatedBody.status;
  if (nextStatus === 'assigned' && !report.assignedVolunteer) {
    throw new AppError(
      'Assign a volunteer through the assignment workflow before setting this status',
      409,
      'VOLUNTEER_ASSIGNMENT_REQUIRED',
    );
  }
  if (nextStatus === 'verified' && report.assignedVolunteer) {
    throw new AppError(
      'Remove the volunteer assignment before returning this report to verified',
      409,
      'VOLUNTEER_UNASSIGNMENT_REQUIRED',
    );
  }
  assertReportTransition({
    currentStatus: previousStatus,
    nextStatus,
    role: request.user.role,
  });
  report.status = nextStatus;
  if (nextStatus === 'rejected') report.assignedVolunteer = null;
  await report.save();
  let history;
  try {
    history = await ReportStatusHistory.create({
      report: report._id,
      previousStatus,
      newStatus: nextStatus,
      changedBy: request.user._id,
      actorType: 'user',
      note: request.validatedBody.note,
    });
    await recordAudit({
      actor: request.user._id,
      action: 'report.status_changed',
      targetType: 'report',
      targetId: report._id,
      summary: `Changed report ${report._id} status from ${previousStatus} to ${nextStatus}`,
    });
  } catch (error) {
    if (history) await ReportStatusHistory.deleteOne({ _id: history._id });
    report.status = previousStatus;
    report.assignedVolunteer = previousVolunteer;
    await report.save();
    throw error;
  }

  response.json({
    success: true,
    data: { report: serializeReport(report, request.user) },
  });
});
