import AppError from '../utils/AppError.js';

const transitions = {
  new: ['verified', 'rejected'],
  verified: ['assigned', 'rejected'],
  assigned: ['in_progress', 'verified', 'rejected'],
  in_progress: ['resolved', 'assigned', 'rejected'],
  resolved: ['closed', 'in_progress'],
  closed: ['in_progress'],
  rejected: [],
};

export function assertReportTransition({ currentStatus, nextStatus, role }) {
  if (!transitions[currentStatus]?.includes(nextStatus)) {
    throw new AppError(
      `The report cannot move from ${currentStatus} to ${nextStatus}`,
      409,
      'INVALID_STATUS_TRANSITION',
    );
  }

  if (role === 'volunteer') {
    const volunteerTransitions = {
      assigned: ['in_progress'],
      in_progress: ['resolved'],
    };
    if (!volunteerTransitions[currentStatus]?.includes(nextStatus)) {
      throw new AppError(
        'Volunteers can only start or resolve their assigned reports',
        403,
        'FORBIDDEN',
      );
    }
  } else if (role !== 'admin') {
    throw new AppError('You are not allowed to change report status', 403, 'FORBIDDEN');
  }
}
