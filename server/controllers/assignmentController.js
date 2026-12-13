import asyncHandler from '../utils/asyncHandler.js';
import { assignVolunteer, unassignVolunteer } from '../services/assignmentService.js';
import { serializeReport } from '../services/reportService.js';

export const assignReport = asyncHandler(async (request, response) => {
  const report = await assignVolunteer(
    request.validatedParams.id,
    request.validatedBody.volunteerId,
    request.user._id,
  );
  response.json({
    success: true,
    data: { report: serializeReport(report, request.user) },
  });
});

export const unassignReport = asyncHandler(async (request, response) => {
  const report = await unassignVolunteer(request.validatedParams.id, request.user._id);
  response.json({
    success: true,
    data: { report: serializeReport(report, request.user) },
  });
});
