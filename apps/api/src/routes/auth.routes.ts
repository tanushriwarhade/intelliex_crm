import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { DataStore } from '../services/store';
import { authGuard } from '../middleware/auth';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'intelliex_super_secure_jwt_secret_key_2026_production_grade';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'intelliex_refresh_super_secure_token_secret_2026_rotation';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

const registerSchema = z.object({
  businessName: z.string().min(2),
  ownerName: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
  phone: z.string().min(10),
  city: z.string().default('Mumbai'),
  state: z.string().default('Maharashtra'),
});

router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = loginSchema.parse(req.body);
    const store = DataStore.getInstance();

    const user = store.users.find((u) => u.email.toLowerCase() === email.toLowerCase() && u.isActive);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials. User with this email does not exist.',
      });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials. Password incorrect.',
      });
    }

    const payload = {
      id: user.id,
      tenantId: user.tenantId,
      branchId: user.branchId,
      email: user.email,
      fullName: user.fullName,
      roleType: user.roleType,
    };

    const accessToken = jwt.sign(payload, JWT_SECRET, { expiresIn: '30d' });
    const refreshToken = jwt.sign(payload, JWT_REFRESH_SECRET, { expiresIn: '60d' });

    user.refreshToken = refreshToken;
    user.lastLoginAt = new Date();

    const tenant = store.tenants.find((t) => t.id === user.tenantId);
    const business = store.businesses.find((b) => b.tenantId === user.tenantId);
    const branch = store.branches.find((b) => b.id === user.branchId);

    return res.json({
      success: true,
      message: 'Authentication successful',
      data: {
        accessToken,
        refreshToken,
        user: {
          id: user.id,
          fullName: user.fullName,
          email: user.email,
          roleType: user.roleType,
          branchId: user.branchId,
        },
        tenant: {
          id: tenant?.id,
          name: tenant?.name,
          code: tenant?.code,
          tier: tenant?.subscriptionTier,
        },
        business: {
          id: business?.id,
          legalName: business?.legalName,
          tradeName: business?.tradeName,
          gstin: business?.gstin,
          logoUrl: business?.logoUrl,
          currency: business?.currency,
        },
        branch: branch
          ? {
              id: branch.id,
              name: branch.name,
              code: branch.code,
              invoicePrefix: branch.invoicePrefix,
            }
          : null,
      },
    });
  } catch (err: any) {
    return res.status(400).json({ success: false, message: err.message });
  }
});

router.post('/refresh', (req: Request, res: Response) => {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    return res.status(400).json({ success: false, message: 'Refresh token required' });
  }

  try {
    const decoded = jwt.verify(refreshToken, JWT_REFRESH_SECRET) as any;
    const store = DataStore.getInstance();
    const user = store.users.find((u) => u.id === decoded.id && u.isActive);

    if (!user) {
      return res.status(401).json({ success: false, message: 'User not found or suspended' });
    }

    const payload = {
      id: user.id,
      tenantId: user.tenantId,
      branchId: user.branchId,
      email: user.email,
      fullName: user.fullName,
      roleType: user.roleType,
    };

    const newAccessToken = jwt.sign(payload, JWT_SECRET, { expiresIn: '8h' });
    const newRefreshToken = jwt.sign(payload, JWT_REFRESH_SECRET, { expiresIn: '7d' });

    user.refreshToken = newRefreshToken;

    return res.json({
      success: true,
      data: {
        accessToken: newAccessToken,
        refreshToken: newRefreshToken,
      },
    });
  } catch (err: any) {
    return res.status(401).json({ success: false, message: 'Invalid or expired refresh token' });
  }
});

router.post('/register', async (req: Request, res: Response) => {
  try {
    const data = registerSchema.parse(req.body);
    const store = DataStore.getInstance();

    const existingUser = store.users.find((u) => u.email.toLowerCase() === data.email.toLowerCase());
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'Email already registered.' });
    }

    const tenantId = `tenant-${Date.now()}`;
    const businessId = `biz-${Date.now()}`;
    const branchId = `branch-${Date.now()}`;
    const userId = `user-${Date.now()}`;
    const passwordHash = await bcrypt.hash(data.password, 10);

    const newTenant = {
      id: tenantId,
      name: `${data.businessName} Org`,
      code: `INTLX-${Date.now().toString().slice(-4)}`,
      subscriptionTier: 'ENTERPRISE',
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    store.tenants.push(newTenant);

    const newBusiness = {
      id: businessId,
      tenantId,
      legalName: `${data.businessName} Pvt Ltd`,
      tradeName: data.businessName,
      email: data.email,
      phone: data.phone,
      city: data.city,
      state: data.state,
      country: 'India',
      currency: 'INR',
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    store.businesses.push(newBusiness);

    const newBranch = {
      id: branchId,
      tenantId,
      businessId,
      name: `${data.businessName} Main Store`,
      code: 'MAIN-01',
      city: data.city,
      state: data.state,
      address: `${data.city}, ${data.state}`,
      pincode: '400001',
      invoicePrefix: 'INV',
      isMainBranch: true,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    store.branches.push(newBranch);

    const newUser = {
      id: userId,
      tenantId,
      branchId,
      email: data.email,
      passwordHash,
      fullName: data.ownerName,
      roleType: 'BUSINESS_OWNER',
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    store.users.push(newUser);

    const payload = {
      id: newUser.id,
      tenantId: newUser.tenantId,
      branchId: newUser.branchId,
      email: newUser.email,
      fullName: newUser.fullName,
      roleType: newUser.roleType,
    };
    const accessToken = jwt.sign(payload, JWT_SECRET, { expiresIn: '8h' });

    return res.status(201).json({
      success: true,
      message: 'Business registered successfully!',
      data: {
        accessToken,
        user: { id: newUser.id, fullName: newUser.fullName, email: newUser.email, roleType: newUser.roleType },
        tenant: newTenant,
        business: newBusiness,
        branch: newBranch,
      },
    });
  } catch (err: any) {
    return res.status(400).json({ success: false, message: err.message });
  }
});

router.get('/me', authGuard, (req: Request, res: Response) => {
  const store = DataStore.getInstance();
  const user = store.users.find((u) => u.id === req.user?.id);
  const tenant = store.tenants.find((t) => t.id === req.user?.tenantId);
  const business = store.businesses.find((b) => b.tenantId === req.user?.tenantId);
  const branch = store.branches.find((b) => b.id === user?.branchId);

  return res.json({
    success: true,
    data: {
      user: {
        id: user?.id,
        fullName: user?.fullName,
        email: user?.email,
        roleType: user?.roleType,
        branchId: user?.branchId,
      },
      tenant,
      business,
      branch,
    },
  });
});

export default router;
