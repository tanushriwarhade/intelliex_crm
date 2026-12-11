import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { DataStore } from '../services/store';
import { authGuard } from '../middleware/auth';
import { tenantGuard } from '../middleware/tenant';

const router = Router();
router.use(authGuard, tenantGuard);

router.get('/', (req: Request, res: Response) => {
  const store = DataStore.getInstance();
  const tenantId = req.tenantId!;
  const tasks = store.tasks.filter((t) => t.tenantId === tenantId);

  const enriched = tasks.map((t) => {
    const assignedUser = store.users.find((u) => u.id === t.assignedToId);
    const createdByUser = store.users.find((u) => u.id === t.createdById);
    return {
      ...t,
      assignedToName: assignedUser?.fullName || 'Unassigned',
      createdByName: createdByUser?.fullName || 'Management',
    };
  });

  return res.json({ success: true, count: enriched.length, data: enriched });
});

router.post('/', (req: Request, res: Response) => {
  const schema = z.object({
    title: z.string().min(3),
    description: z.string().optional(),
    priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).default('MEDIUM'),
    assignedToId: z.string().optional(),
    dueDate: z.string().optional(),
  });

  try {
    const data = schema.parse(req.body);
    const store = DataStore.getInstance();
    const tenantId = req.tenantId!;

    const newTask = {
      id: `task-${Date.now()}`,
      tenantId,
      title: data.title,
      description: data.description || '',
      priority: data.priority,
      status: 'PENDING',
      dueDate: data.dueDate ? new Date(data.dueDate) : new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
      createdById: req.user?.id || 'user-002',
      assignedToId: data.assignedToId || null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    store.tasks.unshift(newTask);
    return res.status(201).json({ success: true, message: 'Task assigned successfully', data: newTask });
  } catch (err: any) {
    return res.status(400).json({ success: false, message: err.message });
  }
});

router.put('/:id', (req: Request, res: Response) => {
  const store = DataStore.getInstance();
  const tenantId = req.tenantId!;
  const task = store.tasks.find((t) => t.id === req.params.id && t.tenantId === tenantId);

  if (!task) return res.status(404).json({ success: false, message: 'Task not found' });

  Object.assign(task, req.body, { updatedAt: new Date() });
  return res.json({ success: true, message: 'Task updated', data: task });
});

export default router;
