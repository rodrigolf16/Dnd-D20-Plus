// Acciones estándar y opciones tácticas oficiales PHB 2024 (pp. 15, 23-26, 214, 360-376)
export const STANDARD_ACTIONS = [
  { id: 'std-dash', name: 'Correr', kind: 'action', icon: '⚡', short: 'Suma tu velocidad al movimiento disponible este turno (p. 364).', meta: 'Usa acción' },
  { id: 'std-disengage', name: 'Destrabarse', kind: 'action', icon: '↺', short: 'Tu movimiento no provoca ataques de oportunidad este turno (p. 366).', meta: 'Usa acción' },
  { id: 'std-dodge', name: 'Esquivar', kind: 'action', icon: '⛨', short: 'Ataques contra ti tienen Desventaja y tus salv. DES tienen Ventaja hasta tu próximo turno (p. 367).', meta: 'Usa acción' },
  { id: 'std-hide', name: 'Esconderse', kind: 'action', icon: '◐', short: 'Prueba de DES (Sigilo) CD 15: si la superas ganas Invisible y el total es la CD de Percepción para hallarte (p. 367).', meta: 'd20 + Sigilo (CD 15)', diceKind: 'stealth' },
  { id: 'std-help', name: 'Ayudar', kind: 'action', icon: '✚', short: 'Das Ventaja a un aliado en una prueba (si eres competente) o en su próximo ataque contra un enemigo a ≤1,5 m (p. 362).', meta: 'Usa acción' },
  { id: 'std-search', name: 'Buscar', kind: 'action', icon: '🔍', short: 'Prueba de SAB (Percepción, Perspicacia, Medicina o Supervivencia) para hallar criaturas ocultas o pistas (p. 363).', meta: 'd20 + SAB', diceKind: 'search' },
  { id: 'std-study', name: 'Estudiar', kind: 'action', icon: '📖', short: 'Prueba de INT (Arcano, Historia, Investigación, Naturaleza o Religión) para analizar enemigos u objetos (p. 368).', meta: 'd20 + INT', diceKind: 'study' },
  { id: 'std-influence', name: 'Influir', kind: 'action', icon: '💬', short: 'Prueba de CAR (Persuasión, Engaño, Intimidación) o Trato con animales (CD 15 o INT objetivo, p. 369).', meta: 'd20 + CAR', diceKind: 'influence' },
  { id: 'std-utilize', name: 'Utilizar', kind: 'action', icon: '🎒', short: 'Usar un objeto no mágico (2.ª interacción de objeto, botiquín, equipar/quitar escudo, p. 376).', meta: 'Usa acción' },
  { id: 'std-ready', name: 'Preparar acción', kind: 'action', icon: '⧗', short: 'Define un desencadenante y ejecuta tu acción con tu Reacción (conjuro requiere Concentración, p. 372).', meta: 'Acción + Reacción' }
];

export const UNARMED_MODES = [
  { id: 'damage', name: 'Daño sin armas', short: 'Ataque cuerpo a cuerpo (1,5 m): 1 + mod. FUE contundente (p. 362).' },
  { id: 'grapple', name: 'Agarre', short: 'Objetivo (≤1 talla mayor) hace salv. FUE/DES (CD 8 + FUE + BC) o queda Agarrado.' },
  { id: 'shove', name: 'Empujón', short: 'Objetivo (≤1 talla mayor) hace salv. FUE/DES (CD 8 + FUE + BC) o es empujado 1,5 m / Derribado.' }
];

export const CUNNING_STRIKE_OPTIONS = [
  { id: 'none', name: 'Sin Golpe astuto (daño completo)', costDice: 0, effect: 'Aplica todos los dados de Ataque furtivo.' },
  { id: 'withdraw', name: 'Retirada (-1d6)', costDice: 1, effect: 'Te mueves hasta la mitad de tu velocidad sin provocar ataques de oportunidad (p. 168).' },
  { id: 'trip', name: 'Tropiezo (-1d6)', costDice: 1, save: 'DES', effect: 'Objetivo Grande o menor: salv. DES o cae Derribado (p. 169).' },
  { id: 'poison', name: 'Veneno (-1d6)', costDice: 1, save: 'CON', effect: 'Requiere útiles de envenenador: salv. CON o queda Envenenado 1 min (p. 169).' }
];

export const MASTERY_DESCRIPTIONS = {
  mellar: 'Mellar (Nick): traslada el ataque extra de arma Ligera dentro de la Acción Atacar (sin gastar Acción adicional; máx. 1 vez/turno, p. 214).',
  molestar: 'Molestar (Vex): si impactas y haces daño, ganas Ventaja en tu próximo ataque contra ese objetivo hasta el final de tu siguiente turno.',
  hender: 'Hender (Cleave): al impactar cuerpo a cuerpo, haces 1 ataque extra a otra criatura a ≤1,5 m de la 1.ª y en tu alcance (sin sumar mod. positivo al daño, 1/turno).',
  rozar: 'Rozar (Graze): si fallas la tirada de ataque, igual infliges daño igual a tu modificador de característica (mín. 0).',
  empujar: 'Empujar (Push): al impactar, puedes empujar a una criatura Grande o menor hasta 3 m en línea recta alejándola de ti.',
  derribar: 'Derribar (Topple): al impactar, el objetivo hace salvación de CON (CD 8 + BC + mod.) o cae Derribado.',
  ralentizar: 'Ralentizar (Slow): al impactar y hacer daño, reduces la velocidad del objetivo en 3 m hasta el inicio de tu próximo turno (no acumulable).',
  debilitar: 'Debilitar (Sap): al impactar, el objetivo tiene Desventaja en su próxima tirada de ataque antes del inicio de tu siguiente turno.'
};
