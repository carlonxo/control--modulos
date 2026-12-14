import assert from 'node:assert/strict'
import test from 'node:test'
import { distribuirConfirmacionesEntrega } from '../utils/entregaConfirmada.js'

const clave = (item) => item.codigo

test('cierra solo las unidades escaneadas, también si el material aparece en más de una fila', () => {
  const items = [
    { id: 'a', codigo: 'CAB', cantidad: 2 },
    { id: 'b', codigo: 'CAB', cantidad: 2 },
    { id: 'c', codigo: 'BOR', cantidad: 4 },
    { id: 'd', codigo: 'TOR', cantidad: 1 },
  ]
  assert.deepEqual(distribuirConfirmacionesEntrega(items, clave, { CAB: 3, BOR: 2 }), [
    { id: 'a', escaneado: 2 },
    { id: 'b', escaneado: 1 },
    { id: 'c', escaneado: 2 },
  ])
})

test('acepta fracciones y bloquea confirmar más de lo solicitado', () => {
  const items = [{ id: 'a', codigo: 'CAB', cantidad: 0.3 }]
  assert.deepEqual(distribuirConfirmacionesEntrega(items, clave, { CAB: 0.2 + 0.1 }), [
    { id: 'a', escaneado: 0.3 },
  ])
  assert.throws(() => distribuirConfirmacionesEntrega(items, clave, { CAB: 0.4 }), /superan/)
})
