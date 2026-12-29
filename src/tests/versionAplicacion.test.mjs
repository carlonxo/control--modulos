import assert from 'node:assert/strict'
import test from 'node:test'
import { comprobarNuevaVersion, esErrorCargaVista } from '../utils/versionAplicacion.js'

const url = 'https://control-modulos.example/'
const documento = (...entradas) => ({ querySelectorAll: () => entradas.map((src) => ({ getAttribute: () => src })) })
const actual = documento('/assets/index-actual.js')
const revisar = (opciones = {}) => comprobarNuevaVersion({
  documento: actual,
  url,
  solicitar: async () => ({ ok: true, url, text: async () => '/assets/index-distinto.js' }),
  analizarHtml: (texto) => documento(texto),
  ...opciones,
})

test('solo detecta errores de carga de una vista o sus recursos', () => {
  assert.equal(esErrorCargaVista(new TypeError('Failed to fetch dynamically imported module: https://example.com/assets/Vista.js')), true)
  assert.equal(esErrorCargaVista(new Error('Unable to preload CSS for /assets/estilos.css')), true)
  assert.equal(esErrorCargaVista(new TypeError('Failed to fetch')), false)
  assert.equal(esErrorCargaVista(new Error('Error al guardar nota')), false)
})

test('confirma actualización solo cuando cambia el paquete principal del mismo sitio', async () => {
  assert.equal(await revisar(), true)
  assert.equal(await revisar({ analizarHtml: () => actual }), false)
  assert.equal(await revisar({ analizarHtml: () => documento('https://otro.example/assets/index-distinto.js') }), false)
  assert.equal(await revisar({ analizarHtml: () => documento('/src/main.jsx') }), false)
})

test('no anuncia nueva versión si el servidor no responde o redirige fuera del sitio', async () => {
  assert.equal(await revisar({ solicitar: async () => { throw new TypeError('Sin conexión') } }), false)
  assert.equal(await revisar({ solicitar: async () => ({ ok: false }) }), false)
  assert.equal(await revisar({ solicitar: async () => ({ ok: true, url: 'https://otro.example/' }) }), false)
})
