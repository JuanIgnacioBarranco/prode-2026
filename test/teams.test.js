import { test } from 'node:test';
import assert from 'node:assert/strict';
import { teams, groups, hosts, HOST_ADV } from '../data/teams.js';

test('hay 48 equipos', () => {
  assert.equal(Object.keys(teams).length, 48);
});

test('12 grupos de 4 equipos cada uno', () => {
  assert.equal(Object.keys(groups).length, 12);
  for (const g of Object.keys(groups)) assert.equal(groups[g].length, 4, `grupo ${g}`);
});

test('España sigue #1 por Elo (2129) tras la jornada 1', () => {
  const top = Object.entries(teams).sort((a, b) => b[1].elo - a[1].elo)[0];
  assert.equal(top[0], 'Spain');
  assert.equal(top[1].elo, 2129);
});

test('cada equipo tiene es, iso y group', () => {
  for (const [name, t] of Object.entries(teams)) {
    assert.ok(t.es && t.iso && t.group, `${name} incompleto`);
  }
});

test('los 3 anfitriones y la ventaja de localía', () => {
  assert.deepEqual([...hosts].sort(), ['Canada', 'Mexico', 'United States']);
  assert.equal(HOST_ADV, 100);
});
