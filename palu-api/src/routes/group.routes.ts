import { Router } from 'express';

import * as groupController from '../controllers/group.controller.js';
import { requireAuth } from '../middleware/requireAuth.js';

export const groupRouter = Router();

groupRouter.use(requireAuth);

groupRouter.post('/', groupController.createGroup);
groupRouter.get('/', groupController.listGroups);
groupRouter.post('/join', groupController.joinGroup);
groupRouter.get('/:groupId', groupController.getGroup);
groupRouter.get('/:groupId/members', groupController.listMembers);
groupRouter.post('/:groupId/invite/rotate', groupController.rotateInvite);
