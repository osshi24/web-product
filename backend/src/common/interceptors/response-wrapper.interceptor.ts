import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page?: number;
  limit?: number;
}

function isPaginatedResult<T>(val: unknown): val is PaginatedResult<T> {
  return (
    typeof val === 'object' &&
    val !== null &&
    'data' in val &&
    'total' in val &&
    Array.isArray((val as PaginatedResult<T>).data)
  );
}

@Injectable()
export class ResponseWrapperInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next.handle().pipe(
      map((value) => {
        if (isPaginatedResult(value)) {
          const { data, total, page = 1, limit = 12 } = value;
          return { data, meta: { total, page, limit } };
        }
        return { data: value, meta: null };
      }),
    );
  }
}
