import {postForm, postFormLogin} from './http';

export type LoginRequest = {
  username: string;
  password: string;
};

export async function login(req: LoginRequest): Promise<Response> {
  const body = new URLSearchParams({
    username: req.username,
    password: req.password,
  }).toString();
  return postFormLogin(body);
}

