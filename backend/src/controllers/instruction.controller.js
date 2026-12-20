import {
  deleteAllInstructionsService,
  deleteHandoffService,
  deleteScheduledInstructionsService,
} from '../services/instruction.service.js';

const deleteHandoff = async (req, res) => {
  const result = await deleteHandoffService(req.userId, req.params.id, req.requestId);
  return res.status(200).json({ ...result, message: result.deleted ? 'Instruction deleted' : 'Instruction was already deleted' });
};

const deleteScheduledInstructions = async (req, res) => {
  const result = await deleteScheduledInstructionsService(req.userId, req.requestId);
  return res.status(200).set('Cache-Control', 'no-store').json({
    ...result,
    message: result.deleted ? 'Scheduled instructions deleted' : 'Scheduled instructions were already deleted',
  });
};

const deleteAllInstructions = async (req, res) => {
  const result = await deleteAllInstructionsService(req.userId, req.requestId);
  return res.status(200).set('Cache-Control', 'no-store').json({ message: 'Instructions deleted', ...result });
};

export { deleteAllInstructions, deleteHandoff, deleteScheduledInstructions };
