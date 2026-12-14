import assert from 'node:assert/strict'
import test from 'node:test'
import { resumirCorreccionEntrega } from '../utils/correccionesEntrega.js'

test('muestra solo el material modificado por su nombre, sin depender del orden', () => {
  const antes = [
    { codigo: 'MMSMSB0029', material: 'EQU. HERMETICO TUBO LED IP65 2* 18W T8', cantidad: 4 },
    { codigo: 'MMGMGD0319', material: 'FALSO POLO BLANCO PARA TABLERO', cantidad: 2 },
  ]
  const despues = [antes[1], { ...antes[0], cantidad: 2 }]
  assert.deepEqual(resumirCorreccionEntrega(antes, despues), [{
    clave: 'codigo:MMSMSB0029', codigo: 'MMSMSB0029', material: antes[0].material, antes: 4, despues: 2,
  }])
})

test('suma duplicados y muestra materiales agregados y retirados con cero', () => {
  const antes = [
    { codigo: 'cab1', material: 'Cable', cantidad: 0.1 },
    { codigo: ' CAB1 ', material: 'Cable', cantidad: 0.2 },
    { codigo: 'E01', material: 'Enchufe', cantidad: 4 },
  ]
  const despues = [{ codigo: 'C01', material: 'Caja', cantidad: 3 }, { codigo: 'CAB1', material: 'Cable', cantidad: 0.3 }]
  assert.deepEqual(resumirCorreccionEntrega(antes, despues).map(({ material, antes, despues }) => [material, antes, despues]), [
    ['Caja', 0, 3], ['Enchufe', 4, 0],
  ])
})
