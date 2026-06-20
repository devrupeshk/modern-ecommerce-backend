import { Response } from 'express';
import jwt from 'jsonwebtoken';
import { IUserPayload } from '../types/index';

const JWT_SECRET = process.env.JWT_SECRET || 'supersecretjwtsecretkeychangeinproduction';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'supersecretjwtrefreshsecretkeychangeinproduction';

export const generateAccessToken = (payload: IUserPayload): string => {
  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: (process.env.JWT_ACCESS_EXPIRE || '15m') as any,
  });
};

export const generateRefreshToken = (payload: IUserPayload): string => {
  return jwt.sign(payload, JWT_REFRESH_SECRET, {
    expiresIn: (process.env.JWT_REFRESH_EXPIRE || '7d') as any,
  });
};


export const sendTokenResponse = (
  user: { _id: any; email: string; role: 'customer' | 'admin' },
  statusCode: number,
  res: Response
): void => {
  const payload: IUserPayload = {
    id: user._id.toString(),
    email: user.email,
    role: user.role,
  };

  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);

  const isProduction = process.env.NODE_ENV === 'production';

  // Cook options
  const cookieOptions = {
    httpOnly: true,
    secure: isProduction, // HTTPS only in prod
    sameSite: (isProduction ? 'none' : 'lax') as 'none' | 'lax',
  };

  // Set access token cookie (expires in 15m)
  res.cookie('accessToken', accessToken, {
    ...cookieOptions,
    maxAge: 15 * 60 * 1000, // 15 minutes
  });

  // Set refresh token cookie (expires in 7d)
  res.cookie('refreshToken', refreshToken, {
    ...cookieOptions,
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });

  res.status(statusCode).json({
    success: true,
    user: {
      id: user._id,
      email: user.email,
      role: user.role,
    },
  });
};

export const clearTokenCookies = (res: Response): void => {
  const isProduction = process.env.NODE_ENV === 'production';
  const cookieOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite: (isProduction ? 'none' : 'lax') as 'none' | 'lax',
  };

  res.clearCookie('accessToken', cookieOptions);
  res.clearCookie('refreshToken', cookieOptions);
};
