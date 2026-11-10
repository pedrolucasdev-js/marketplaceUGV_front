import { cn as cnLib } from 'cn';

export type ClassValue =
  | string
  | number
  | boolean
  | undefined
  | null
  | { [key: string]: boolean | number | string | null | undefined }
  | ClassValue[];

export function cn(...inputs: ClassValue[]): string {
  return (cnLib as (...args: unknown[]) => string)(...inputs);
}
