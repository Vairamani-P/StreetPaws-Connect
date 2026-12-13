import AuditEvent from '../models/AuditEvent.js';
import Report from '../models/Report.js';
import User from '../models/User.js';
import { recordAudit } from '../services/auditService.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getPageInfo, getPagination } from '../utils/pagination.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const getDashboardSummary = asyncHandler(async (_request, response) => {
  const [reportStatuses, reportUrgencies, userRoles, activeVolunteers] = await Promise.all([
    Report.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Report.aggregate([{ $group: { _id: '$urgency', count: { $sum: 1 } } }]),
    User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
    User.countDocuments({
      role: 'volunteer',
      isActive: true,
      isEmailVerified: true,
      'volunteerProfile.isAvailable': true,
    }),
  ]);

  const countBy = (entries) =>
    Object.fromEntries(entries.map(({ _id, count }) => [_id, count]));
  const statuses = countBy(reportStatuses);
  const urgencies = countBy(reportUrgencies);
  const roles = countBy(userRoles);

  response.json({
    success: true,
    data: {
      reports: {
        total: Object.values(statuses).reduce((total, count) => total + count, 0),
        byStatus: statuses,
        byUrgency: urgencies,
      },
      users: {
        total: Object.values(roles).reduce((total, count) => total + count, 0),
        byRole: roles,
        availableVolunteers: activeVolunteers,
      },
    },
  });
});

export const listAdminUsers = asyncHandler(async (request, response) => {
  const { page, limit } = request.validatedQuery;
  const { skip } = getPagination(page, limit);
  const filter = {};
  const { search, role, isActive } = request.validatedQuery;
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: pattern }, { email: pattern }];
  }
  if (role) filter.role = role;
  if (isActive !== undefined) filter.isActive = isActive === 'true';

  const [items, total] = await Promise.all([
    User.find(filter)
      .select('name email role isActive isEmailVerified volunteerProfile.isAvailable createdAt')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    User.countDocuments(filter),
  ]);

  response.json({
    success: true,
    data: { items, pagination: getPageInfo(total, page, limit) },
  });
});

export const updateAdminUser = asyncHandler(async (request, response) => {
  const user = await User.findById(request.validatedParams.id);
  if (!user) throw new AppError('User not found', 404, 'USER_NOT_FOUND');

  const { isActive, role } = request.validatedBody;
  if (
    user._id.equals(request.user._id) &&
    (!isActive || (role !== undefined && role !== 'admin'))
  ) {
    throw new AppError('You cannot deactivate or demote your own account', 409, 'SELF_ROLE_CHANGE');
  }
  if (!isActive || (role !== undefined && role !== 'volunteer')) {
    const hasOpenAssignments = await Report.exists({
      assignedVolunteer: user._id,
      status: { $in: ['assigned', 'in_progress'] },
    });
    if (hasOpenAssignments) {
      throw new AppError(
        "Resolve or reassign this volunteer's active reports before changing their account",
        409,
        'VOLUNTEER_HAS_OPEN_ASSIGNMENTS',
      );
    }
  }

  const previousActive = user.isActive;
  const previousRole = user.role;
  user.isActive = isActive;
  if (role !== undefined) user.role = role;
  await user.save();

  try {
    await recordAudit({
      actor: request.user._id,
      action: 'user.updated',
      targetType: 'user',
      targetId: user._id,
      summary: `Updated ${user.name}: ${previousRole} / ${previousActive ? 'active' : 'inactive'} to ${user.role} / ${user.isActive ? 'active' : 'inactive'}`,
    });
  } catch (error) {
    user.isActive = previousActive;
    user.role = previousRole;
    await user.save();
    throw error;
  }

  response.json({
    success: true,
    data: {
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
        isEmailVerified: user.isEmailVerified,
        volunteerProfile: user.volunteerProfile,
      },
    },
  });
});

export const listAdminAuditEvents = asyncHandler(async (request, response) => {
  const { page, limit, action } = request.validatedQuery;
  const { skip } = getPagination(page, limit);
  const filter = action ? { action } : {};
  const [items, total] = await Promise.all([
    AuditEvent.find(filter)
      .populate('actor', 'name role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    AuditEvent.countDocuments(filter),
  ]);

  response.json({
    success: true,
    data: { items, pagination: getPageInfo(total, page, limit) },
  });
});
