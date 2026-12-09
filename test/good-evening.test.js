const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { server } = require('../server');

let base;

before(async () => {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
});

test('GET /good-evening returns 200', async () => {
  const response = await fetch(`${base}/good-evening`);
  assert.equal(response.status, 200);
});

test('GET /good-evening body is exactly Good evening', async () => {
  const response = await fetch(`${base}/good-evening`);
  assert.equal(await response.text(), 'Good evening');
});

test('GET /good-evening content type is exactly text/plain', async () => {
  const response = await fetch(`${base}/good-evening`);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'text/plain');
});

test('GET /hello-world still returns Hello world', async () => {
  const response = await fetch(`${base}/hello-world`);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'text/plain');
  assert.equal(await response.text(), 'Hello world');
});

test('server starts with both routes registered', async () => {
  assert.equal(server.listening, true);
  const helloWorld = await fetch(`${base}/hello-world`);
  assert.equal(helloWorld.status, 200);
  assert.equal(await helloWorld.text(), 'Hello world');
  const goodEvening = await fetch(`${base}/good-evening`);
  assert.equal(goodEvening.status, 200);
  assert.equal(await goodEvening.text(), 'Good evening');
});
