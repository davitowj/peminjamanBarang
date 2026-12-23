import { Request, Response, NextFunction } from 'express';

export function requireLoginApi(req: Request, res: Response, next: NextFunction): void {
  if (!req.session.user) {
    res.status(401).json({ error: 'Silakan login terlebih dahulu.' });
    return;
  }
  next();
}

export function requireAdminApi(req: Request, res: Response, next: NextFunction): void {
  if (!req.session.user) {
    res.status(401).json({ error: 'Silakan login terlebih dahulu.' });
    return;
  }
  if (req.session.user.role !== 'admin') {
    res.status(403).json({ error: 'Akses ditolak. Fitur ini khusus Admin.' });
    return;
  }
  next();
}
