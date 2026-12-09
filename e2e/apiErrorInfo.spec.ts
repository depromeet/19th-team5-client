import { expect, test } from '@playwright/test';
import { AxiosError, CanceledError } from 'axios';
import { getApiErrorInfo } from '../src/apis/getApiErrorInfo.ts';

test('reads the HTTP status independently of the server error code', () => {
  const read = (data: unknown) =>
    getApiErrorInfo(
      Object.assign(new AxiosError('Request failed', 'ERR_BAD_REQUEST'), {
        response: { status: 409, data },
      }),
    );

  expect(read({ code: 'ROOM_FULL' })).toEqual({
    status: 409,
    code: 'ROOM_FULL',
  });
  for (const data of [null, 'Conflict', {}, { code: 409 }]) {
    expect(read(data)).toEqual({ status: 409, code: undefined });
  }
});

test('errors without an HTTP response have no status or server code', () => {
  for (const error of [
    new AxiosError('Network Error', 'ERR_NETWORK'),
    new CanceledError(),
    new Error('Session changed'),
    undefined,
  ]) {
    expect(getApiErrorInfo(error)).toEqual({
      status: undefined,
      code: undefined,
    });
  }
});
