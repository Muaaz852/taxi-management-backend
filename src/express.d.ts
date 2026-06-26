import { Request as ExpressRequest } from 'express';

// Extend the Request interface to include the user property
declare module 'express' {
  interface Request {
    user?: any; // Define the user property
  }
}
