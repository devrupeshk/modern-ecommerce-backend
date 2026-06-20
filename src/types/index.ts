import { Request } from 'express';
import { Schema } from 'mongoose';

export interface IUserAddress {
  _id?: Schema.Types.ObjectId | string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
}

export interface IUserPayload {
  id: string;
  email: string;
  role: 'customer' | 'admin';
}

export interface AuthenticatedRequest extends Request {
  user?: IUserPayload;
}
