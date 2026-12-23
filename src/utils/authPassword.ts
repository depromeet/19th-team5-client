export const passwordHint = '8~64자, 영문과 숫자 포함';
export const passwordPattern = /^(?=.*[a-zA-Z])(?=.*[0-9]).{8,64}$/u;

export const emailPattern =
  /^(?!\.)(?!.*\.\.)(?!.*\.@)(?=.{1,254}$)[\x21-\x7E]+@[^@]+\.[^@]+$/;
