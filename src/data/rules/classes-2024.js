// Catálogo universal de las 12 clases oficiales del Manual del Jugador 2024
export const CLASSES_2024 = {
  guerrero: {
    id: 'guerrero',
    name: 'Guerrero',
    regex: /guerrero|fighter/i,
    hitDie: 10,
    extraAttack: lvl => (lvl >= 20 ? 4 : lvl >= 11 ? 3 : lvl >= 5 ? 2 : 1),
    counters: lvl => [
      { key: 'second-wind', name: 'Tomar aliento', max: lvl >= 10 ? 4 : lvl >= 4 ? 3 : 2, reset: 'short', shortRestore: 1 },
      ...(lvl >= 2 ? [{ key: 'action-surge', name: 'Acción súbita', max: lvl >= 17 ? 2 : 1, reset: 'short' }] : []),
      ...(lvl >= 9 ? [{ key: 'indomitable', name: 'Indomable', max: lvl >= 17 ? 3 : lvl >= 13 ? 2 : 1, reset: 'long' }] : [])
    ]
  },
  paladin: {
    id: 'paladin',
    name: 'Paladín',
    regex: /palad[ií]n/i,
    hitDie: 10,
    extraAttack: lvl => (lvl >= 5 ? 2 : 1),
    counters: lvl => [
      { key: 'lay-on-hands', name: 'Imposición de manos (PG)', max: lvl * 5, reset: 'long' },
      ...(lvl >= 3 ? [{ key: 'channel-divinity', name: 'Canalizar divinidad', max: lvl >= 11 ? 3 : 2, reset: 'short', shortRestore: 1 }] : [])
    ]
  },
  monje: {
    id: 'monje',
    name: 'Monje',
    regex: /monje|monk/i,
    hitDie: 8,
    extraAttack: lvl => (lvl >= 5 ? 2 : 1),
    martialArtsDie: lvl => (lvl >= 17 ? '1d12' : lvl >= 11 ? '1d10' : lvl >= 5 ? '1d8' : '1d6'),
    counters: lvl => (lvl >= 2 ? [{ key: 'focus-points', name: 'Puntos de concentración', max: lvl, reset: 'short' }] : [])
  },
  clerigo: {
    id: 'clerigo',
    name: 'Clérigo',
    regex: /cl[eé]rigo|cleric/i,
    hitDie: 8,
    extraAttack: () => 1,
    counters: lvl => (lvl >= 2 ? [{ key: 'channel-divinity', name: 'Canalizar divinidad', max: lvl >= 18 ? 4 : lvl >= 6 ? 3 : 2, reset: 'short', shortRestore: 1 }] : [])
  },
  hechicero: {
    id: 'hechicero',
    name: 'Hechicero',
    regex: /hechicero|sorcerer/i,
    hitDie: 6,
    extraAttack: () => 1,
    counters: lvl => [
      { key: 'innate-sorcery', name: 'Hechicería innata', max: 2, reset: 'long' },
      ...(lvl >= 2 ? [{ key: 'sorcery-points', name: 'Puntos de hechicería', max: lvl, reset: 'long' }] : [])
    ]
  },
  brujo: {
    id: 'brujo',
    name: 'Brujo',
    regex: /brujo|warlock/i,
    hitDie: 8,
    extraAttack: () => 1,
    pactMagic: true,
    counters: lvl => (lvl >= 2 ? [{ key: 'magical-cunning', name: 'Astucia mágica', max: 1, reset: 'long' }] : [])
  },
  barbaro: {
    id: 'barbaro',
    name: 'Bárbaro',
    regex: /b[aá]rbaro|barbarian/i,
    hitDie: 12,
    extraAttack: lvl => (lvl >= 5 ? 2 : 1),
    counters: lvl => [{ key: 'rage', name: 'Furia', max: lvl >= 17 ? 6 : lvl >= 12 ? 5 : lvl >= 6 ? 4 : lvl >= 3 ? 3 : 2, reset: 'short', shortRestore: 1 }]
  },
  bardo: {
    id: 'bardo',
    name: 'Bardo',
    regex: /bardo|bard/i,
    hitDie: 8,
    extraAttack: (lvl, c) => (lvl >= 6 && /valor|danza|espada/i.test(c?.className || '') ? 2 : 1),
    bardicDie: lvl => (lvl >= 15 ? '1d12' : lvl >= 10 ? '1d10' : lvl >= 5 ? '1d8' : '1d6'),
    counters: () => []
  },
  druida: {
    id: 'druida',
    name: 'Druida',
    regex: /druida|druid/i,
    hitDie: 8,
    extraAttack: () => 1,
    counters: lvl => (lvl >= 2 ? [{ key: 'wild-shape', name: 'Forma salvaje', max: lvl >= 17 ? 4 : lvl >= 6 ? 3 : 2, reset: 'short', shortRestore: 1 }] : [])
  },
  explorador: {
    id: 'explorador',
    name: 'Explorador',
    regex: /explorador|ranger/i,
    hitDie: 10,
    extraAttack: lvl => (lvl >= 5 ? 2 : 1),
    counters: () => []
  },
  mago: {
    id: 'mago',
    name: 'Mago',
    regex: /mago|wizard/i,
    hitDie: 6,
    extraAttack: () => 1,
    counters: () => [{ key: 'arcane-recovery', name: 'Recuperación arcana', max: 1, reset: 'long' }]
  },
  picaro: {
    id: 'picaro',
    name: 'Pícaro',
    regex: /p[ií]caro|rogue/i,
    hitDie: 8,
    extraAttack: () => 1,
    counters: () => []
  }
};

// Catálogo base de armas PHB 2024 para enriquecer fichas nuevas/sincronizadas desde Nivel20
export const WEAPON_DEFAULTS_2024 = [
  { rx: /espad[oó]n|greatsword/i, reach: 1.5, mastery: 'Rozar', tags: ['pesada', 'dos manos', 'cuerpo a cuerpo'] },
  { rx: /hacha a dos manos|greataxe/i, reach: 1.5, mastery: 'Hender', tags: ['pesada', 'dos manos', 'cuerpo a cuerpo'] },
  { rx: /maza a dos manos|maul/i, reach: 1.5, mastery: 'Derribar', tags: ['pesada', 'dos manos', 'cuerpo a cuerpo'] },
  { rx: /alabarda|guja|halberd|glaive/i, reach: 3, mastery: 'Hender', tags: ['pesada', 'alcance', 'dos manos', 'cuerpo a cuerpo'] },
  { rx: /pica|pike/i, reach: 3, mastery: 'Empujar', tags: ['pesada', 'alcance', 'dos manos', 'cuerpo a cuerpo'] },
  { rx: /espada larga|longsword/i, reach: 1.5, mastery: 'Debilitar', tags: ['versátil', 'cuerpo a cuerpo'] },
  { rx: /hacha de batalla|battleaxe/i, reach: 1.5, mastery: 'Derribar', tags: ['versátil', 'cuerpo a cuerpo'] },
  { rx: /martillo de guerra|warhammer/i, reach: 1.5, mastery: 'Empujar', tags: ['versátil', 'cuerpo a cuerpo'] },
  { rx: /estoque|rapier/i, reach: 1.5, mastery: 'Molestar', tags: ['sutil', 'cuerpo a cuerpo'] },
  { rx: /cimitarra|scimitar/i, reach: 1.5, mastery: 'Mellar', tags: ['ligera', 'sutil', 'cuerpo a cuerpo'] },
  { rx: /espada corta|shortsword/i, reach: 1.5, mastery: 'Molestar', tags: ['ligera', 'sutil', 'cuerpo a cuerpo'] },
  { rx: /daga|dagger/i, reach: 1.5, normalRange: 6, longRange: 18, mastery: 'Mellar', tags: ['ligera', 'sutil', 'arrojadiza', 'cuerpo a cuerpo'] },
  { rx: /hacha de mano|handaxe/i, reach: 1.5, normalRange: 6, longRange: 18, mastery: 'Molestar', tags: ['ligera', 'arrojadiza', 'cuerpo a cuerpo'] },
  { rx: /jabalina|javelin/i, reach: 1.5, normalRange: 9, longRange: 36, mastery: 'Ralentizar', tags: ['arrojadiza', 'cuerpo a cuerpo'] },
  { rx: /lanza|spear/i, reach: 1.5, normalRange: 6, longRange: 18, mastery: 'Debilitar', tags: ['versátil', 'arrojadiza', 'cuerpo a cuerpo'] },
  { rx: /l[aá]tigo|whip/i, reach: 3, mastery: 'Ralentizar', tags: ['sutil', 'alcance', 'cuerpo a cuerpo'] },
  { rx: /arco largo|longbow/i, normalRange: 45, longRange: 180, mastery: 'Ralentizar', tags: ['pesada', 'distancia', 'dos manos'], range: true },
  { rx: /arco corto|shortbow/i, normalRange: 24, longRange: 96, mastery: 'Molestar', tags: ['distancia', 'dos manos'], range: true },
  { rx: /ballesta pesada|heavy crossbow/i, normalRange: 30, longRange: 120, mastery: 'Empujar', tags: ['pesada', 'distancia', 'recarga', 'ballesta'], range: true },
  { rx: /ballesta ligera|light crossbow/i, normalRange: 24, longRange: 96, mastery: 'Ralentizar', tags: ['distancia', 'recarga', 'ballesta'], range: true },
  { rx: /ballesta de mano|hand crossbow/i, normalRange: 9, longRange: 36, mastery: 'Molestar', tags: ['ligera', 'distancia', 'recarga', 'ballesta'], range: true },
  { rx: /honda|ondha|sling/i, normalRange: 9, longRange: 36, mastery: 'Ralentizar', tags: ['distancia'], range: true }
];
