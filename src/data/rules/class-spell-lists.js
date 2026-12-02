// Catálogo oficial PHB 2024 de maestrías y listas de conjuros disponibles por clase (Nv. 0 a 3)
export const WEAPON_MASTERY_NAMES = [
  'Mellar',
  'Molestar',
  'Hender',
  'Rozar',
  'Empujar',
  'Derribar',
  'Ralentizar',
  'Debilitar'
];

export const CLASS_SPELL_LISTS_2024 = {
  explorador: {
    0: ['Saber druídico', 'Guía', 'Látigo de espinas'],
    1: [
      'Marca del cazador', 'Alarma', 'Buenas bayas', 'Curar heridas', 'Detectar magia',
      'Detectar venenos y enfermedades', 'Encantar animal', 'Enmarañar', 'Golpe apresador',
      'Zancada prodigiosa', 'Hablar con los animales', 'Salto', 'Nube de oscurecimiento',
      'Absorber elementos', 'Descarga de espinas', 'Golpe de céfiro'
    ],
    2: [
      'Pasar sin rastro', 'Crecimiento espinoso', 'Silencio', 'Cuerda mágica', 'Ayuda',
      'Restablecimiento menor', 'Protección contra veneno', 'Piel de corteza',
      'Arma mágica', 'Localizar objeto', 'Visión en la oscuridad'
    ],
    3: ['Conjurar animales', 'Disipar magia', 'Hablar con las plantas', 'Caminar sobre el agua', 'Revivificar']
  },
  druida: {
    0: ['Guía', 'Látigo de espinas', 'Shillelagh', 'Saber druídico', 'Voluta estelar', 'Producir llama', 'Rociada venenosa', 'Resistencia', 'Elementalismo'],
    1: [
      'Buenas bayas', 'Cuchillo de hielo', 'Curar heridas', 'Detectar magia',
      'Detectar venenos y enfermedades', 'Encantar animal', 'Enmarañar', 'Fuego feérico',
      'Hablar con los animales', 'Nube de oscurecimiento', 'Ola atronadora',
      'Palabra de curación', 'Salto', 'Zancada prodigiosa', 'Absorber elementos'
    ],
    2: [
      'Crecimiento espinoso', 'Rayo de luna', 'Pasar sin rastro', 'Piel de corteza',
      'Calentar metal', 'Esfera de llamas', 'Inmovilizar persona', 'Protección contra veneno',
      'Restablecimiento menor', 'Ayuda', 'Visión en la oscuridad', 'Localizar objeto'
    ],
    3: [
      'Conjurar animales', 'Convocar relámpago', 'Disipar magia', 'Aura de vitalidad',
      'Hablar con las plantas', 'Caminar sobre el agua', 'Revivificar'
    ]
  },
  mago: {
    0: [
      'Descarga de fuego', 'Rayo de escarcha', 'Ilusión menor', 'Mano de mago',
      'Prestidigitación', 'Luz', 'Mensaje', 'Reparar', 'Toque helado', 'Golpe certero'
    ],
    1: [
      'Armadura de mago', 'Escudo', 'Proyectil mágico', 'Detectar magia', 'Dormir',
      'Encontrar familiar', 'Caída de pluma', 'Manos ardientes', 'Orbe cromático',
      'Cuchillo de hielo', 'Disfrazarse', 'Hechizar persona', 'Identificar',
      'Comprender idiomas', 'Grasa', 'Ola atronadora', 'Risa horrible de Tasha',
      'Nube de oscurecimiento', 'Salto', 'Zancada prodigiosa', 'Absorber elementos', 'Alarma'
    ],
    2: [
      'Paso brumoso', 'Hacer añicos', 'Invisibilidad', 'Telaraña', 'Rayo abrasador',
      'Imagen especular', 'Inmovilizar persona', 'Sugestión', 'Oscuridad',
      'Ceguera/Sordera', 'Cuerda mágica', 'Arma mágica', 'Visión en la oscuridad', 'Localizar objeto'
    ],
    3: [
      'Bola de fuego', 'Contrahechizo', 'Disipar magia', 'Volar', 'Acelerar',
      'Ralentizar', 'Patrón hipnótico', 'Relámpago', 'Miedo', 'Imagen mayor', 'Don de lenguas'
    ]
  },
  bardo: {
    0: ['Burla dañina', 'Mano de mago', 'Prestidigitación', 'Ilusión menor', 'Luz', 'Mensaje', 'Reparar', 'Golpe certero'],
    1: [
      'Caída de pluma', 'Curar heridas', 'Disfrazarse', 'Dormir', 'Fuego feérico',
      'Ola atronadora', 'Palabra de curación', 'Susurros disonantes', 'Heroísmo',
      'Hechizar persona', 'Detectar magia', 'Identificar', 'Comprender idiomas',
      'Risa horrible de Tasha', 'Hablar con los animales', 'Zancada prodigiosa'
    ],
    2: [
      'Hacer añicos', 'Invisibilidad', 'Inmovilizar persona', 'Sugestión', 'Silencio',
      'Ceguera/Sordera', 'Calentar metal', 'Ayuda', 'Restablecimiento menor',
      'Imagen especular', 'Localizar objeto'
    ],
    3: [
      'Patrón hipnótico', 'Disipar magia', 'Miedo', 'Ralentizar', 'Imagen mayor',
      'Don de lenguas', 'Hablar con las plantas'
    ]
  },
  clerigo: {
    0: ['Llama sagrada', 'Guía', 'Taumaturgia', 'Luz', 'Reparar', 'Estabilizar', 'Resistencia'],
    1: ['Bendición', 'Curar heridas', 'Palabra de curación', 'Escudo de fe', 'Rayo guía', 'Orden imperiosa', 'Santuario', 'Infligir heridas', 'Detectar magia'],
    2: ['Arma espiritual', 'Ayuda', 'Inmovilizar persona', 'Restablecimiento menor', 'Protección contra veneno', 'Silencio', 'Ceguera/Sordera'],
    3: ['Espíritus guardianes', 'Revivificar', 'Palabra de curación en masa', 'Disipar magia', 'Don de lenguas', 'Caminar sobre el agua']
  },
  paladin: {
    0: [],
    1: ['Bendición', 'Curar heridas', 'Escudo de fe', 'Orden imperiosa', 'Heroísmo', 'Castigo abrasador', 'Castigo colérico', 'Detectar magia'],
    2: ['Encontrar corcel', 'Ayuda', 'Arma mágica', 'Restablecimiento menor', 'Protección contra veneno'],
    3: ['Aura de vitalidad', 'Revivificar', 'Disipar magia']
  },
  hechicero: {
    0: ['Descarga de fuego', 'Rayo de escarcha', 'Ilusión menor', 'Mano de mago', 'Prestidigitación', 'Luz', 'Mensaje', 'Toque helado'],
    1: ['Escudo', 'Armadura de mago', 'Proyectil mágico', 'Orbe cromático', 'Manos ardientes', 'Ola atronadora', 'Dormir', 'Caída de pluma', 'Hechizar persona', 'Absorber elementos'],
    2: ['Paso brumoso', 'Hacer añicos', 'Telaraña', 'Invisibilidad', 'Rayo abrasador', 'Inmovilizar persona', 'Sugestión', 'Oscuridad', 'Ceguera/Sordera'],
    3: ['Bola de fuego', 'Contrahechizo', 'Disipar magia', 'Volar', 'Acelerar', 'Ralentizar', 'Patrón hipnótico', 'Relámpago', 'Miedo']
  },
  brujo: {
    0: ['Descarga sobrenatural', 'Ilusión menor', 'Mano de mago', 'Prestidigitación', 'Toque helado', 'Golpe certero'],
    1: ['Maldición', 'Armadura de agathys', 'Represión infernal', 'Hechizar persona', 'Comprender idiomas'],
    2: ['Paso brumoso', 'Oscuridad', 'Invisibilidad', 'Inmovilizar persona', 'Sugestión', 'Imagen especular'],
    3: ['Contrahechizo', 'Disipar magia', 'Hambre de hadar', 'Patrón hipnótico', 'Volar', 'Miedo', 'Don de lenguas']
  }
};
