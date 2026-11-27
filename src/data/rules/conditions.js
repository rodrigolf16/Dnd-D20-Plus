// 15 Estados oficiales de D&D 2024 (Manual del Jugador 2024, Apéndice C, pp. 360-375)
export const CONDITIONS_2024 = {
  Agarrado: {
    id: 'Agarrado',
    icon: '✊',
    speedZero: true,
    short: 'Velocidad 0 m. Desventaja en ataques contra cualquier criatura distinta al captor.'
  },
  Apresado: {
    id: 'Apresado',
    icon: '🕸',
    speedZero: true,
    attacksAgainstAdv: true,
    attacksByDisadv: true,
    dexSaveDisadv: true,
    short: 'Velocidad 0 m. Ataques contra ti tienen Ventaja; tus ataques y salv. DES tienen Desventaja.'
  },
  Asustado: {
    id: 'Asustado',
    icon: '😱',
    attacksByDisadv: true,
    short: 'Desventaja en pruebas y ataques mientras veas la fuente; no puedes acercarte a ella.'
  },
  Aturdido: {
    id: 'Aturdido',
    icon: '💫',
    incapacitates: true,
    attacksAgainstAdv: true,
    short: 'Incapacitado. Falla salv. FUE/DES automáticamente. Ataques contra ti tienen Ventaja.'
  },
  Cegado: {
    id: 'Cegado',
    icon: '🙈',
    attacksAgainstAdv: true,
    attacksByDisadv: true,
    short: 'No ves. Ataques contra ti tienen Ventaja; tus ataques tienen Desventaja.'
  },
  Derribado: {
    id: 'Derribado',
    icon: '⬇',
    prone: true,
    attacksByDisadv: true,
    short: 'Ataques a ≤1,5 m tienen Ventaja; ataques a >1,5 m tienen Desventaja. Tus ataques tienen Desventaja. Levantarse cuesta mitad de velocidad.'
  },
  Ensordecido: {
    id: 'Ensordecido',
    icon: '🔇',
    short: 'No oyes; fallas automáticamente pruebas que dependan del oído.'
  },
  Envenenado: {
    id: 'Envenenado',
    icon: '☠',
    attacksByDisadv: true,
    short: 'Desventaja en tiradas de ataque y pruebas de característica.'
  },
  Hechizado: {
    id: 'Hechizado',
    icon: '💖',
    short: 'No puedes atacar al hechizador; este tiene Ventaja en pruebas sociales contigo.'
  },
  Incapacitado: {
    id: 'Incapacitado',
    icon: '⛔',
    incapacitates: true,
    short: 'Sin Acciones, Acciones adicionales ni Reacciones. Pierdes Concentración y no puedes hablar.'
  },
  Inconsciente: {
    id: 'Inconsciente',
    icon: '💤',
    incapacitates: true,
    speedZero: true,
    prone: true,
    attacksAgainstAdv: true,
    autoCritMelee: true,
    short: 'Incapacitado y Derribado. Falla salv. FUE/DES. Ataques ≤1,5 m son Crítico automático.'
  },
  Invisible: {
    id: 'Invisible',
    icon: '👻',
    invisible: true,
    short: 'Ventaja en Iniciativa y ataques; ataques contra ti tienen Desventaja (si no pueden verte).'
  },
  Paralizado: {
    id: 'Paralizado',
    icon: '⚡',
    incapacitates: true,
    speedZero: true,
    attacksAgainstAdv: true,
    autoCritMelee: true,
    short: 'Incapacitado. Falla salv. FUE/DES. Ataques contra ti: Ventaja y Crítico automático a ≤1,5 m.'
  },
  Petrificado: {
    id: 'Petrificado',
    icon: '🗿',
    incapacitates: true,
    speedZero: true,
    attacksAgainstAdv: true,
    resistAll: true,
    short: 'Incapacitado, resistencia a todo daño, inmune a veneno/enfermedad. Ataques contra ti: Ventaja.'
  },
  Cansancio: {
    id: 'Cansancio',
    icon: '😮‍💨',
    short: 'PHB 2024: -2 × nivel en pruebas d20 y -1,5 m × nivel en velocidad. Nivel 6 = muerte.'
  }
};

export const CONDITION_NAMES = Object.keys(CONDITIONS_2024);

export const EXHAUSTION_PENALTY_PER_LEVEL = 2;
export const EXHAUSTION_SPEED_PENALTY_M = 1.5;
export const EXHAUSTION_MAX_LEVEL = 6;
