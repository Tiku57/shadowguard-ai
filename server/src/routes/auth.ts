import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../db/prisma';
import { authenticate, AuthenticatedRequest, signToken } from '../middleware/auth';

const router = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const demoLoginSchema = z.object({
  role: z.enum(['ADMIN', 'ANALYST', 'EMPLOYEE']),
});

router.post('/login', async (req: Request, res: Response) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Valid email and password are required.' });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email.toLowerCase().trim() },
    });

    if (!user) {
      res.status(401).json({ error: 'Invalid credentials.' });
      return;
    }

    const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid credentials.' });
      return;
    }

    const authUser = {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      role: user.role as 'ADMIN' | 'ANALYST' | 'EMPLOYEE',
      department: user.department,
    };

    const token = signToken(authUser);
    res.json({ token, user: authUser });
  } catch (err) {
    console.error('[Auth Login Error]', err);
    res.status(500).json({ error: 'Authentication failed.' });
  }
});

router.post('/demo-login', async (req: Request, res: Response) => {
  try {
    const parsed = demoLoginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Role must be ADMIN, ANALYST, or EMPLOYEE.' });
      return;
    }

    const user = await prisma.user.findFirst({
      where: { role: parsed.data.role },
      orderBy: { createdAt: 'asc' },
    });

    if (!user) {
      res.status(404).json({ error: 'Demo user not initialized.' });
      return;
    }

    const authUser = {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      role: user.role as 'ADMIN' | 'ANALYST' | 'EMPLOYEE',
      department: user.department,
    };

    const token = signToken(authUser);
    res.json({ token, user: authUser });
  } catch (err) {
    console.error('[Demo Login Error]', err);
    res.status(500).json({ error: 'Demo sign-in failed.' });
  }
});

router.get('/me', authenticate, (req: AuthenticatedRequest, res: Response) => {
  res.json({ user: req.user });
});

export default router;
