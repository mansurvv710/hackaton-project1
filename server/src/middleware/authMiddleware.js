import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'logiflow_super_secret_jwt_key_2026';

export const signToken = (user) => {
  return jwt.sign(
    {
      id: user._id,
      email: user.email,
      name: user.name,
      role: user.role || 'Dispatcher'
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
};

export const protect = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Avtorizatsiya talab qilinadi! Tizimga kiring (Bearer token yo\'q).' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Token yaroqsiz yoki muddati tugagan. Qayta tizimga kiring.' });
  }
};
