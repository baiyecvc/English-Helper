import { Router } from 'express';
import { register, login } from '../services/auth.js';

const router = Router();

function isValidEmail(email: string): boolean {
  const at = email.indexOf('@');
  return at > 0 && email.indexOf('.', at) > at + 1;
}

router.post('/register', async (req, res) => {
  try {
    const { email, password } = req.body as { email: string; password: string };
    if (!email || !isValidEmail(email)) {
      res.status(400).json({ error: '邮箱格式不正确' });
      return;
    }
    if (!password || password.length < 6) {
      res.status(400).json({ error: '密码至少 6 位' });
      return;
    }
    const { user, token } = await register(email, password);
    res.json({ token, email: user.email });
  } catch (e) {
    res.status(400).json({ error: (e as Error).message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body as { email: string; password: string };
    const { user, token } = await login(email, password);
    res.json({ token, email: user.email });
  } catch (e) {
    res.status(400).json({ error: (e as Error).message });
  }
});

export default router;
