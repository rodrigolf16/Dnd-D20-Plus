// Descripciones de rasgos, dotes y características PHB 2024
export const FEATURE_DESCRIPTIONS = {
  'ataque adicional': 'Cuando realizas la acción Atacar en tu turno, puedes hacer dos ataques en lugar de uno.',
  'enemigo predilecto': 'Siempre tienes Marca del cazador preparada y usos gratis sin gastar espacio de conjuro (no cuenta para el límite de 1 espacio/turno).',
  'explorador hábil': 'Pericia en habilidades e idiomas adicionales.',
  'lanzamiento de conjuros': 'Lanzas conjuros preparados. Recuerda: máx. 1 espacio de conjuro por turno (trucos y usos gratis no cuentan, p. 236).',
  'emboscador pavoroso': '1/turno al impactar con arma, añade +2d6 psíquico (y asusta si el objetivo falla salv. SAB, p. 106).',
  'salto emboscador': 'En tu 1.er turno de combate tu velocidad aumenta +3 m y sumas SAB a Iniciativa (p. 106).',
  'visión en la umbra': 'Visión en la oscuridad 36 m. En oscuridad total tienes estado Invisible frente a criaturas que dependan de visión en la oscuridad.',
  'recuperación arcana': '1/descanso largo: durante un descanso corto recuperas espacios de conjuro por un total de hasta mitad de tu nivel redondeado arriba (3 niveles a nv. 5, p. 138).',
  'cambio crónico': 'Reacción: obliga a una criatura a 9 m a repetir un ataque, prueba o salvación (2 usos/descanso largo).',
  'conciencia temporal': 'Sumas tu modificador de Inteligencia a tus tiradas de Iniciativa.',
  'furia': 'Acción adicional (10 min): bono de daño cuerpo a cuerpo con FUE, resistencia a contundente/perforante/cortante, Ventaja en FUE; sin conjuros ni Concentración (p. 51).',
  'frenesí': 'Si usas Ataque temerario en Furia, tu 1.er impacto del turno suma tantos d6 como tu bono de daño de Furia (2d6 a nv. 5, p. 55).',
  'ataque temerario': 'Decláralo en tu 1.er ataque del turno: Ventaja en ataques con FUE hasta el inicio de tu siguiente turno; ataques contra ti tienen Ventaja (p. 52).',
  'conocimiento primigenio': 'En Furia puedes usar FUE para Acrobacias, Intimidación, Percepción, Sigilo y Supervivencia (p. 52).',
  'abrasión del fuego': 'Goliat (Gigante de fuego, p. 192): al impactar con un ataque, añade +1d10 de daño de fuego (BC = 3 usos/descanso largo).',
  'forma grande': 'Goliat nv. 5 (p. 192): Acción adicional (10 min, 1/DL) para volverte Grande (2×2 en mapa), +3 m de velocidad y Ventaja en pruebas de FUE.',
  'defensa sin armadura': 'Sin armadura, tu CA es 10 + mod. DES + mod. CON.',
  'movimiento rápido': '+3 m de velocidad mientras no lleves armadura pesada.',
  'sentir el peligro': 'Ventaja en salvaciones de DES contra efectos que puedas ver.',
  'acción astuta': 'Acción adicional para Correr, Destrabarse o Esconderte.',
  'ataque furtivo': '1/turno (+3d6 a nv. 5) con arma sutil o a distancia si tienes Ventaja o un aliado no incapacitado a ≤1,5 m del objetivo (sin Desventaja, p. 167).',
  'esquiva asombrosa': 'Reacción al ser impactado por un atacante que ves: reduces a la mitad el daño de ese ataque.',
  'puntería certera': 'Acción adicional: Ventaja en tu próximo ataque este turno si no te has movido (tu velocidad pasa a 0 m).',
  'golpe astuto': 'Sacrifica 1d6 de Ataque furtivo para aplicar Retirada, Tropiezo (salv. DES) o Veneno (salv. CON) (pp. 168-169).',
  'asesinar': 'Ventaja en Iniciativa; en Ronda 1 tienes Ventaja vs. criaturas que aún no actuaron y sumas tu nivel de Pícaro (+5) al daño del Ataque furtivo (p. 170).',
  'fortuna de los medianos': 'Cuando sacas un 1 natural en cualquier prueba d20, puedes volver a tirar el dado y usar el nuevo resultado (p. 194).',
  'forma salvaje': 'Acción adicional (Círculo de la Luna): adopta forma de bestia.',
  'formas del círculo': 'Círculo de la Luna (p. 97): en Forma Salvaje ganas 3×nivel PG temporales (15 PG temp), CA mín. 13+SAB (17) y puedes lanzar conjuros del Círculo de la Luna.',
  'resurgimiento salvaje': 'Sin acción (p. 93): gasta un espacio de conjuro para ganar 1 uso de Forma Salvaje, o 1 Forma Salvaje para recuperar un espacio nv. 1 (1/DL).',
  'inspiración bárdica': 'Acción adicional (18 m): otorga 1d8 a un aliado (se gasta tras fallar una prueba d20, p. 59).',
  'inspiración en combate': 'Colegio del Valor (p. 67): el aliado puede sumar el d8 de Inspiración al daño o usarlo como Reacción para sumarlo a su CA contra un ataque.',
  'fuente de inspiración': 'Recuperas Inspiración bárdica en descanso corto y puedes gastar 1 espacio de conjuro (sin acción) para recuperar 1 uso (p. 61).',
  'músico': 'Tras descanso corto o largo, das Inspiración Heroica a tantos aliados como tu BC (3 aliados, p. 202).',
  'experto en ballestas': 'Ignoras Recarga en ballestas, no tienes Desventaja por disparar con enemigo a 1,5 m, y sumas tu mod. de característica al daño de ballesta de mano secundaria (p. 204).',
  'combate con dos armas': 'Cuando haces el ataque extra de un arma Ligera, sumas tu modificador de característica al daño (p. 209).',
  'maestría con armas': 'Aplicas las propiedades de maestría de tus armas dominadas (p. 214).',
  'maestro de armas': 'Concede dominio de la propiedad de maestría de un tipo de arma.',
  'alerta': 'Sumas tu BC a Iniciativa y puedes intercambiar tu posición en iniciativa con un aliado dispuesto.'
};

export const ENEMY_TRANSLATIONS = {
  trasgo: 'goblin', goblin: 'goblin', hobgoblin: 'hobgoblin', orco: 'orc', ogro: 'ogre',
  trol: 'troll', esqueleto: 'skeleton', zombi: 'zombie', lobo: 'wolf', oso: 'bear',
  'oso lechuza': 'owlbear', dragón: 'dragon', dragon: 'dragon', araña: 'spider',
  bandido: 'bandit', vampiro: 'vampire', fantasma: 'ghost', espectro: 'wraith',
  lich: 'lich', demonio: 'demon', diablo: 'devil', gólem: 'golem', golem: 'golem',
  hidra: 'hydra', minotauro: 'minotaur', medusa: 'medusa', gárgola: 'gargoyle',
  arpía: 'harpy', gigante: 'giant', serpiente: 'snake', kobold: 'kobold', gnoll: 'gnoll', mímico: 'mimic'
};

export const ABILITY_KEYS = ['Fue', 'Des', 'Con', 'Int', 'Sab', 'Car'];

export const ABILITY_NAMES = {
  Fue: 'Fuerza',
  Des: 'Destreza',
  Con: 'Constitución',
  Int: 'Inteligencia',
  Sab: 'Sabiduría',
  Car: 'Carisma'
};
