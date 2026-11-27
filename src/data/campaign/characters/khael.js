export const KHAEL = {
  id: 'khael',
  name: 'Khael',
  avatar: 'assets/portraits/khael.svg',
  owner: 'Rodrigo',
  species: 'Elfo de los bosques',
  size: 'Mediano',
  level: 5,
  className: 'Explorador 5 · Acechador en la penumbra',
  hp: 53,
  maxHp: 63,
  ac: 17,
  initiative: 12,
  speed: 10.5,
  perception: 7,
  stats: {
    Fue: '13 (+1)',
    Des: '20 (+5)',
    Con: '17 (+3)',
    Int: '14 (+2)',
    Sab: '18 (+4)',
    Car: '12 (+1)'
  },
  saves: { Fue: 4, Des: 8, Con: 3, Int: 2, Sab: 4, Car: 1 },
  skills: {
    Acrobacias: 5,
    Atletismo: 1,
    'Conocimiento arcano': 2,
    Engaño: 1,
    Historia: 2,
    Interpretación: 1,
    Intimidación: 1,
    Investigación: 5,
    'Juego de manos': 8,
    Medicina: 4,
    Naturaleza: 2,
    Percepción: 7,
    Perspicacia: 7,
    Persuasión: 1,
    Religión: 2,
    Sigilo: 11,
    Supervivencia: 7,
    'Trato con animales': 4
  },
  masteries: ['Mellar', 'Molestar'],
  feats: ['Combate con dos armas', 'Experto en ballestas', 'Alerta'],
  features: [
    'Elfo de los bosques',
    'Ataque adicional',
    'Enemigo predilecto',
    'Explorador hábil',
    'Lanzamiento de conjuros',
    'Maestría con armas',
    'Acechador en la penumbra',
    'Conjuros de acechador en la penumbra',
    'Emboscador pavoroso',
    'Salto emboscador',
    'Visión en la umbra',
    'Visión en la oscuridad',
    'Trance',
    'Linaje feérico'
  ],
  spells: {
    saveDc: 15,
    attack: 7,
    prepared: 6,
    level1Slots: 4,
    level2Slots: 2,
    freeHuntersMark: 3,
    freeInnateSpells: ['Zancada prodigiosa', 'Pasar sin rastro'],
    names: [
      'Marca del cazador', 'Zancada prodigiosa', 'Pasar sin rastro', 'Saber druídico',
      'Alarma', 'Buenas bayas', 'Curar heridas', 'Detectar magia',
      'Detectar venenos y enfermedades', 'Disfrazarse', 'Encantar animal', 'Enmarañar', 'Golpe apresador'
    ],
    castingTimes: {
      Alarma: '1 minuto · ritual'
    }
  },
  weapons: [
    { name: 'Ballesta de mano', attack: 8, damage: '1d6+5', type: 'perforante', mastery: 'Molestar', ability: 'Des', normalRange: 9, longRange: 36, tags: ['ligera', 'distancia', 'recarga', 'ballesta'], range: true },
    { name: 'Ballesta de mano (2.ª)', attack: 8, damage: '1d6+5', type: 'perforante', mastery: 'Molestar', ability: 'Des', normalRange: 9, longRange: 36, tags: ['ligera', 'distancia', 'recarga', 'ballesta'], range: true },
    { name: 'Espada corta', attack: 8, damage: '1d6+5', type: 'perforante', mastery: 'Molestar', ability: 'Des', reach: 1.5, tags: ['ligera', 'sutil'] },
    { name: 'Daga 1', attack: 8, damage: '1d4+5', type: 'perforante', mastery: 'Mellar', ability: 'Des', reach: 1.5, normalRange: 6, longRange: 18, tags: ['ligera', 'arrojadiza', 'sutil'] },
    { name: 'Daga 2', attack: 8, damage: '1d4+5', type: 'perforante', mastery: 'Mellar', ability: 'Des', reach: 1.5, normalRange: 6, longRange: 18, tags: ['ligera', 'arrojadiza', 'sutil'] },
    { name: 'Cimitarra', attack: 8, damage: '1d6+5', type: 'cortante', mastery: 'Mellar', ability: 'Des', reach: 1.5, tags: ['ligera', 'sutil'] }
  ],
  equipment: [
    'Armadura de cuero tachonado', 'Ballesta de mano ×2', 'Espada corta', 'Daga 1', 'Daga 2', 'Cimitarra',
    'Herramientas de ladrón', 'Paquete de explorador', 'Flechas', 'Canalizador druídico'
  ],
  languages: ['Común', 'Élfico', 'Dracónico', 'Silvano (Feérico)'],
  proficiencies: ['Armadura intermedia', 'Armadura ligera', 'Armas marciales', 'Armas sencillas', 'Escudo'],
  background: 'Caótico bueno · Elfo de los bosques · Explorador 5, Acechador en la penumbra',
  details: [
    'Alineamiento: Caótico bueno',
    'Edad: 91',
    'Ideal: la justicia no siempre se consigue siguiendo las reglas.',
    'Vínculo: la daga de su padre representa su familia y todo lo que perdió.',
    'Defecto: le cuesta confiar y suele resolver todo por su cuenta.',
    'Temor: descubrir que su familia sobrevivió y que no llegó a tiempo para salvarla.',
    'Motivación: encontrar a los responsables y descubrir qué ocurrió aquella noche.',
    'Frase: «No necesito que me veas venir. Solo necesito que no me veas marcharme».',
    'Trasfondo: Criminal.'
  ]
};
