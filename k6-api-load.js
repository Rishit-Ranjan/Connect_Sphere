import http from 'k6/http';
import { check, sleep } from 'k6';
import { Trend } from 'k6/metrics';

const apiLatency = {};
for (const api of ['root', 'me', 'users', 'posts', 'notices', 'events', 'resources', 'rooms', 'direct_messages', 'notifications']) {
  apiLatency[api] = new Trend(`latency_${api}`, true);
}

export const options = {
  scenarios: {
    api_load: {
      executor: 'constant-vus',
      vus: Number(__ENV.VUS || 5),
      duration: __ENV.DURATION || '30s'
    }
  },
  thresholds: {
    http_req_failed: ['rate<0.05'],
    http_req_duration: ['p(95)<1000']
  }
};

const base = __ENV.BASE_URL || 'http://localhost:5000';
const email = __ENV.ADMIN_EMAIL;
const password = __ENV.ADMIN_PASSWORD;

export function setup() {
  const login = http.post(`${base}/api/auth/login`, JSON.stringify({ query: email, password }), {
    headers: { 'Content-Type': 'application/json' }, tags: { api: 'auth_login' }
  });
  check(login, { 'login succeeded': (response) => response.status === 200 });
  let token = '';
  try { token = login.json('token') || login.json('accessToken') || ''; } catch (_) {}
  return { token };
}

export default function (data) {
  const headers = data.token ? { Authorization: `Bearer ${data.token}` } : {};
  const requests = [
    ['root', `${base}/`],
    ['me', `${base}/api/users/me`],
    ['users', `${base}/api/users`],
    ['posts', `${base}/api/posts`],
    ['notices', `${base}/api/notices`],
    ['events', `${base}/api/events`],
    ['resources', `${base}/api/resources`],
    ['rooms', `${base}/api/rooms`],
    ['direct_messages', `${base}/api/direct-messages`],
    ['notifications', `${base}/api/notifications`]
  ];
  for (const [api, url] of requests) {
    const response = http.get(url, { headers, tags: { api } });
    apiLatency[api].add(response.timings.duration);
    check(response, { [`${api} returned < 500`]: (res) => res.status < 500 });
  }
  sleep(1);
}
