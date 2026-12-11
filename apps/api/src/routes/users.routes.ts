import { Router, Request, Response } from 'express';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { DataStore } from '../services/store';
import { authGuard } from '../middleware/auth';
import { tenantGuard } from '../middleware/tenant';
import { roleGuard } from '../middleware/role';

const router = Router();
router.use(authGuard, tenantGuard);

router.get('/', (req: Request, res: Response) => {
  const store = DataStore.getInstance();
  const tenantId = req.tenantId!;
  const users = store.users.filter((u) => u.tenantId === tenantId && u.isActive);

  const safeUsers = users.map((u) => ({
    id: u.id,
    fullName: u.fullName,
    email: u.email,
    roleType: u.roleType,
    branchId: u.branchId,
    createdAt: u.createdAt,
  }));

  return res.json({ success: true, count: safeUsers.length, data: safeUsers });
});

router.post('/', roleGuard(['BUSINESS_OWNER', 'STORE_MANAGER']), async (req: Request, res: Response) => {
  const schema = z.object({
    fullName: z.string().min(2),
    email: z.string().email(),
    password: z.string().min(6),
    roleType: z.string(),
    branchId: z.string().optional(),
  });

  try {
    const data = schema.parse(req.body);
    const store = DataStore.getInstance();
    const tenantId = req.tenantId!;

    const existing = store.users.find((u) => u.email.toLowerCase() === data.email.toLowerCase());
    if (existing) {
      return res.status(400).json({ success: false, message: 'User with this email already exists' });
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const newUser = {
      id: `user-${Date.now()}`,
      tenantId,
      branchId: data.branchId || store.branches.find((b) => b.tenantId === tenantId)?.id || 'branch-bandra-001',
      fullName: data.fullName,
      email: data.email,
      passwordHash,
      roleType: data.roleType,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    store.users.push(newUser);

    return res.status(201).json({
      success: true,
      message: 'Staff user account created',
      data: {
        id: newUser.id,
        fullName: newUser.fullName,
        email: newUser.email,
        roleType: newUser.roleType,
      },
    });
  } catch (err: any) {
    return res.status(400).json({ success: false, message: err.message });
  }
});

export default router;
