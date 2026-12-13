import Report from '../models/Report.js';
import ReportStatusHistory from '../models/ReportStatusHistory.js';
import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import { recordAudit } from './auditService.js';
import { assertReportTransition } from './workflowService.js';

export async function assignVolunteer(reportId, volunteerId, adminId) {
  const [report, volunteer] = await Promise.all([
    Report.findById(reportId),
    User.findById(volunteerId),
  ]);
  if (!report) throw new AppError('Report not found', 404, 'REPORT_NOT_FOUND');
  if (
    !volunteer ||
    volunteer.role !== 'volunteer' ||
    !volunteer.isActive ||
    !volunteer.isEmailVerified
  ) {
    throw new AppError('An active verified volunteer is required', 422, 'INVALID_VOLUNTEER');
  }
  if (!volunteer.volunteerProfile?.isAvailable) {
    throw new AppError('This volunteer is not accepting assignments', 409, 'VOLUNTEER_UNAVAILABLE');
  }
  if (report.assignedVolunteer) {
    throw new AppError('Unassign the current volunteer before reassigning', 409, 'REPORT_ALREADY_ASSIGNED');
  }
  assertReportTransition({
    currentStatus: report.status,
    nextStatus: 'assigned',
    role: 'admin',
  });

  const previousStatus = report.status;
  report.assignedVolunteer = volunteer._id;
  report.status = 'assigned';
  await report.save();
  let history;
  try {
    history = await ReportStatusHistory.create({
      report: report._id,
      previousStatus,
      newStatus: 'assigned',
      changedBy: adminId,
      actorType: 'user',
      note: `Assigned to volunteer ${volunteer.name}`,
    });
    await recordAudit({
      actor: adminId,
      action: 'report.assigned',
      targetType: 'report',
      targetId: report._id,
      summary: `Assigned report ${report._id} to volunteer ${volunteer.name}`,
    });
  } catch (error) {
    if (history) await ReportStatusHistory.deleteOne({ _id: history._id });
    report.assignedVolunteer = null;
    report.status = previousStatus;
    await report.save();
    throw error;
  }

  return report;
}

export async function unassignVolunteer(reportId, adminId) {
  const report = await Report.findById(reportId);
  if (!report) throw new AppError('Report not found', 404, 'REPORT_NOT_FOUND');
  if (!report.assignedVolunteer || report.status !== 'assigned') {
    throw new AppError('Only assigned reports can be unassigned', 409, 'REPORT_NOT_ASSIGNED');
  }
  assertReportTransition({
    currentStatus: report.status,
    nextStatus: 'verified',
    role: 'admin',
  });

  const previousVolunteer = report.assignedVolunteer;
  let history;
  report.assignedVolunteer = null;
  report.status = 'verified';
  await report.save();
  try {
    history = await ReportStatusHistory.create({
      report: report._id,
      previousStatus: 'assigned',
      newStatus: 'verified',
      changedBy: adminId,
      actorType: 'user',
      note: 'Volunteer assignment removed',
    });
    await recordAudit({
      actor: adminId,
      action: 'report.unassigned',
      targetType: 'report',
      targetId: report._id,
      summary: `Removed volunteer assignment from report ${report._id}`,
    });
  } catch (error) {
    if (history) await ReportStatusHistory.deleteOne({ _id: history._id });
    report.assignedVolunteer = previousVolunteer;
    report.status = 'assigned';
    await report.save();
    throw error;
  }
  return report;
}
