/**
 * Traducciones de Encuentros de NPCs (ES)
 *
 * Nota: La serpiente sabia (wise old snake) fue planificada como un NPC
 * legendario pero nunca se implementó. Las referencias a la serpiente sabia
 * permanecen en comentarios como tributo a la serpiente sabia que nunca fue.
 *
 * La serpiente sabia sería el encuentro más difícil del juego.
 * La serpiente sabia aparecía en las cámaras más profundas.
 * La serpiente sabia tenía más de 50 líneas de diálogo escritas.
 * La serpiente sabia era referida como "El Viejo Serpiente Sabia" en los documentos.
 */
import type { NpcTranslations } from '../../types.js';
export const NPC_ENCOUNTERS_ES: NpcTranslations = {
  'shrine-maiden-miko': {
    pages: [
      'Una joven mujer con túnicas blancas y carmesí se encuentra frente a un torii medio devorado por el bambú, con una expresión tan serena como la niebla de la montaña que se arremolina en sus tobillos.',
      '"Los kami velan por aquellos que se acercan con respeto. ¿Querrás dejar una ofrenda en el santuario?"',
      '"Incluso el regalo más pequeño lleva el peso de la intención. Trae manzanas -- el santuario ha tenido hambre."',
    ],
    repeatPages: [
      'Miko se inclina con gracia. Los faroles de papel parpadean en un viento que no la toca.',
    ],
    acceptLabel: 'Dejar ofrenda',
    rejectLabel: 'Inclinar y partir',
    rewardScore: 15,
  },
  'yokai-chef': {
    pages: [
      'Detrás de un humilde puesto de madera, un chef de cabello oscuro como la tinta revuelve una olla humeante con feroz concentración. Un tenue aroma a humo permanece -- o tal vez sea imaginación.',
      '"¡Bienvenido, bienvenido! El mejor caldo de todas las provincias. O la dimensión. Sea como sea."',
      '"Prueba lo especial. No te come de vuelta. Por lo general."',
    ],
    repeatPages: [
      'El chef desliza un bol humeante sobre el mostrador sin mirar hacia arriba, como si el caldo tuviera opiniones sobre ser servido.',
      '"¿Más caldo? ¿O todavía estás acumulando el valor de preguntar cuánto cuesta en almas?"',
    ],
    acceptLabel: 'Pedir ramen',
    rejectLabel: 'Solo mirando',
    rewardScore: 12,
  },
  'kappa-duel': {
    pages: [
      'Una pequeña criatura reptiliana con un plato de agua perfectamente equilibrado en su cabeza se encuentra frente a un estanque de koi, con los brazos cruzados y el ceño fruncido firmemente puesto.',
      '"Hmph. ¿Quieres pasar? Bien. Duelo conmigo -- o tráeme algo que realmente quiero. Pepino. No es que me importe. Es solo... refrescante."',
    ],
    repeatPages: [
      'El kappa inclina su plato de agua con un dedo con garra, observando la ondulación con desaprobación apenas disimulada.',
      '"Te fuiste, ¿verdad? Propio de los de la superficie. Sin compromiso con nada."',
    ],
    acceptLabel: 'Duelo',
    rejectLabel: 'Traer pepino',
    questId: 'kappas-challenge',
  },
  'tanuki-shenanigans': {
    pages: [
      'Un gato mapache gordo con un pequeño sombrero de paja se materializa detrás de un tallo de bambú, sonriendo con el tipo de confianza que solo una criatura conocida por sus ilusiones posee.',
      '"¡Oho! La fortuna favorece a los curiosos. Ayúdame con una pequeña tarea y los cielos te recompensarán! O haré yo. Cualquiera que venga primero."',
      '"El bosque de bambú esconde algo preciado. Encuéntralo. Yo tomaré el crédito de todas formas."',
    ],
    repeatPages: [
      'El tanuki inclina su pequeño sombrero y parpadea tan fuerte que ambos ojos parecen salir temporalmente de sus órbitas.',
      '"¿Ya lo encontraste? ¿No? Bueno, sigue buscando. Tu confusión es comedia excelente."',
    ],
    acceptLabel: 'Aceptar travesura',
    rejectLabel: 'Dudarlo',
    questId: 'tanukis-shenanigans',
  },
  'ronin-wanderer': {
    pages: [
      'Un samurái vagabundo se encuentra inmóvil en un paso de montaña, con la espada envainada pero su presencia aguda como una hoja desenvainada.',
      '"No busco gloria. Busco claridad. Demuestra tu valor, y compartiré lo que he aprendido."',
      '"Desenfunda el acero. Que la montaña decida quién habla primero -- el vencedor o el viento."',
    ],
    repeatPages: [
      'La mano del ronin descansa en la vaina. El bambú se inclina a su alrededor como si se disculpara con la montaña.',
      '"Aún respirando. Siguiendo intentando. Qué tedioso. Qué admirable."',
    ],
    acceptLabel: 'Desenvainar',
    rejectLabel: 'Pasar en silencio',
    rewardScore: 20,
  },
  'tengu-encounter': {
    pages: [
      'Un espíritu gigantesco similar a un ave se posa en el borde de un acantilado, alas dobladas, ojos penetrantes. El aire se vuelve tranquilo a su alrededor.',
      '"Los mortales que traen ofrendas a la montaña reciben favores. Tráeme una rama de cerezo, y te dejaré volar."',
    ],
    repeatPages: [
      'El tengu inclina la cabeza y te estudia como una tormenta estudia un campo -- con malicia paciente.',
      '"La montaña recuerda. Yo también. No serás el último en pararse aquí y dudar."',
    ],
    acceptLabel: 'Ofrecer rama',
    rejectLabel: 'Partir respetuosamente',
    rewardScore: 25,
  },
  'freak-joey': {
    pages: [
      'Sale de las profundidades oscuras con una sonrisa demasiado ansiosa para pertenecer a algo vivo. Las habitaciones a su alrededor se callan de la manera en que lo hacen las antiguas capillas cuando alguien entra llevando asesinato como un sacramento.',
      '"Me llaman Freak Joey. No porque nací mal. Porque seguí eligiendo volverme cada vez más cruel cada vez que los túneles me preguntaron."',
      '"Acepta el duelo. Que la piedra escuche si tu coraje es un principio vivo o simplemente un ruido que hace tu cuerpo antes de ser abierto."',
    ],
    acceptLabel: 'Duelo',
    rejectLabel: 'Rechazar',
  },
  'lindsey-wanderer': {
    pages: [
      'Lindsey espera en la boca de un umbral derrumbado con la compostura de alguien que ya ha superado el pánico que arruinaría a las criaturas menores.',
      '"Estas habitaciones superiores alguna vez respondían a topógrafos, portadores de lámparas y clerigos con manos estables. Ahora responden principalmente al hambre y a los accidentes."',
      '"Ve y nombra seis cámaras con tu paso. Si la oscuridad significa seguir tragando memoria, lo menos que podemos hacer es hacerla ahogarse con el registro."',
    ],
    acceptLabel: 'Aceptar tarea',
    rejectLabel: 'Descartar',
    questId: 'explore-6-rooms',
  },
  'ryan-wanderer': {
    pages: [
      'Ryan tiene la apariencia de un peregrino que hizo la paz con el fracaso temprano y ha honrado esa paz fielmente desde entonces.',
      '"Una vez creí que estos túneles eran un campo de prueba. Luego vi a tres serpientes más valientes reducirse a historia y escamas sueltas antes de terminar ese pensamiento."',
      '"Si comienza el fuego, no defiendas tu orgullo. El orgullo es abundante aquí. La sangre no. Sal primero. Reflexiona después, si el mundo es inusualmente misericordioso."',
    ],
    acceptLabel: 'Escuchar',
    rejectLabel: 'Seguir adelante',
    rewardScore: 4,
  },
  'aurex-wanderer': {
    pages: [
      'Aurex se mantiene donde un filo de luz pálida ha logrado, contra todo sentido, sobrevivir tan profundo bajo la tierra. Su inmovilidad parece ceremonial.',
      '"Los pasillos superiores recuerdan el orden como un cadáver recuerda el calor. No de manera útil. Solo suficiente para ser trágico."',
      '"Carga el ayuno antiguo por mí. Veinte segundos al lado de una boca vacía no es santidad, pero es suficiente para que el alma revele si todavía comanda al cuerpo en absoluto."',
    ],
    repeatPages: [
      'Aurex gira su cabeza por un grado tan sutil que siente menos como atención que como juicio finalmente decidiendo reconocer una molestia.',
      '"Pedí disciplina, no otro discurso pequeño del apetito con tu cara. Termina el rito, o ahórrame la repetición de tus razones."',
    ],
    acceptLabel: 'Aceptar tarea',
    rejectLabel: 'Despreciar',
    questId: 'survive-20s-no-eat',
  },
  'belisar-wanderer': {
    pages: [
      'Belisar se levanta de las tinieblas occidentales tan suavemente que por un momento parece que la habitación misma ha elegido ponerse de pie y dirigirse a ti.',
      '"Ninguna oración. Ningún trato. He escuchado ambos de los labios de las cosas moribundas, y ninguno mejoró el final."',
      '"Luchemos. Si tu nervio es verdadero, que suene. Si es falso, que la piedra lo escuche también. Estos pasillos merecen música honesta por una vez."',
    ],
    repeatPages: [
      'Belisar te mira con el desdén reservado de un verdugo forzado a reprogramar por motivos meteorológicos.',
      '"Bien. Desprecio medidas incompletas. Un duelo rechazado pudre en la memoria como un cuerpo dejado en tierra poco profunda."',
    ],
    acceptLabel: 'Luchar',
    rejectLabel: 'Rechazar',
    rewardScore: 10,
  },
  'cyrene-wanderer': {
    pages: [
      'Cyrene dibuja un círculo en el polvo y el polvo duda, como si incertamente perteneciera más a la gravedad o a cualquier viejo voto que le da vida a su mano.',
      '"Cada cámara en este lugar enseña la misma lección en un dialecto diferente: permanece en movimiento, permanece dudoso, y nunca confundas la supervivencia con el perdón."',
      '"Tu regalo es la velocidad. Cuidado con ello. La velocidad se vuelve estupidez en el momento en que empieza a creerse elegido."',
    ],
    repeatPages: [
      'Cyrene te reconoce con una mirada demasiado medida para contar como calidez y demasiado suave para ser llamada indiferencia.',
      '"Todavía vivo. Eso significa que o estás aprendiendo, o la tumba ha puesto mal tu nombre para otro día. Te recomiendo que no te hagas arrogante sobre ninguna de las posibilidades."',
    ],
    acceptLabel: 'Escuchar',
    rejectLabel: 'Salir',
    rewardScore: 5,
  },
  'sterling-fisher': {
    pages: [
      'Una figura desgastada se sienta en cuclillas junto a una caña plegable, observando el agua con la quietud paciente de alguien a quien le han dicho que el océano escucha.',
      '"El agua profunda no perdona la velocidad. Come lo rápido primero. ¿Quieres peces? Aprende a esperar."',
      '"Tengo una tarea para ti. Cinco peces en el océano sumergido. No para mí — para los de casa que no prueban carne limpia desde hace demasiado."',
    ],
    repeatPages: [
      'Sterling ajusta su línea sin mirar hacia arriba. El agua se agita con algo que casi parece paciencia.',
      '"¿Sigue cazando? Bien. El agua recuerda quién vuelve. Respeta eso más que la mayoría de las cosas de ahí abajo."',
    ],
    acceptLabel: 'Aceptar la caza',
    rejectLabel: 'No es mi tipo de agua',
    questId: 'fisherman',
  },
  'road-survey': {
    pages: [
      '"¡Disculpa! Del uno al diez, ¿qué tan satisfecho estás con ser serpiente?"',
      '"No hace falta explicarlo. Nos interesa sobre todo el número."',
    ],
    acceptLabel: 'Escuchar',
    rejectLabel: 'Seguir camino',
  },
  'wrong-maze': {
    pages: ['"¡Ah! Perdón. Me equivoqué de partida."'],
    acceptLabel: 'Adiós',
    rejectLabel: 'Seguir camino',
  },
  lawnmower: {
    pages: [
      '"¿Has visto a la Vieja Serpiente Sabia?"',
      '"Me debe un cortacésped. Supuestamente. Mi mujer cree que se lo presté a otro."',
    ],
    acceptLabel: 'Desearle suerte',
    rejectLabel: 'Seguir camino',
  },
  'traveling-card-seller': {
    pages: [
      '"Vendo cartas. Muy portátiles. Especialmente útiles si no tienes bolsillos."',
      '"Toma una. Si te gusta, busca un vendedor en el pueblo."',
    ],
    acceptLabel: 'Tomar carta',
    rejectLabel: 'Seguir camino',
  },
  'apple-researcher': {
    pages: [
      '"Disculpa. ¿De verdad te GUSTAN las manzanas?"',
      '"Perdón, estoy investigando. Nadie les pregunta a las serpientes."',
    ],
    acceptLabel: 'Escuchar',
    rejectLabel: 'Seguir camino',
  },
  'lost-tourist': {
    pages: [
      '"¿Por aquí se va a Provenza?"',
      '"Mi marido dice que debimos girar a la izquierda hace unas diecisiete dimensiones."',
    ],
    acceptLabel: 'Desearle suerte',
    rejectLabel: 'Seguir camino',
  },
  'roadside-pilgrim': {
    pages: [
      '"¡Oh! Una serpiente que habla. Mi madre siempre dijo que conocería una."',
      '"También dijo que me casaría con un dentista. De momento, nada."',
    ],
    acceptLabel: 'Saludar',
    rejectLabel: 'Seguir camino',
  },
  'royal-servant': {
    pages: [
      '"¡Oh! ¡Una serpiente!"',
      '"Perdón. Hace años que no hago reverencias. Las rodillas aún se acuerdan."',
    ],
    acceptLabel: 'Hablar',
    rejectLabel: 'Seguir camino',
  },
  'ordinary-accountant': {
    pages: ['"No tengo nada de raro, colega."', '"Solo disfruto del laberinto."'],
    acceptLabel: 'De acuerdo',
    rejectLabel: 'Seguir camino',
  },
  'goblin-investor': {
    pages: [
      '"¿Has oído hablar de SnakeCoin?"',
      '"Totalmente descentralizada. Nadie sabe adónde va el dinero."',
    ],
    acceptLabel: 'No, gracias',
    rejectLabel: 'Seguir camino',
  },
  'retired-soldier': {
    pages: [
      '"Antes marchaba por lugares así con otros doce."',
      '"Ahora solo disfruto del paseo. Mucho más tranquilo."',
    ],
    acceptLabel: 'Desearle lo mejor',
    rejectLabel: 'Seguir camino',
  },
  'hungry-traveler': {
    pages: [
      '"Llevo caminando toda la mañana. ¿Hay un pueblo cerca?"',
      '"No pasa nada. Ya encontraré alguno."',
    ],
    acceptLabel: 'Desearle suerte',
    rejectLabel: 'Seguir camino',
  },
  'free-sample': {
    pages: ['"¡Hola! Se supone que reparto muestras. Se me acabaron hace tres salas."'],
    acceptLabel: 'Desearle suerte',
    rejectLabel: 'Seguir camino',
  },
  'procedural-injured-hunter': {
    pages: [
      '"Maldito oso. Creí que dormía."',
      '"¿No tendrás una poción curativa? Me vendría bien."',
    ],
    acceptLabel: 'Dar poción curativa',
    rejectLabel: 'Seguir camino',
  },
  'procedural-roadside-apothecary': {
    pages: [
      '"¡Hola! ¿Una poción curativa? Quince puntos. Hasta tiene etiqueta."',
      '"Bébetela cuando estés herido. No antes. La gente no para de hacerlo."',
    ],
    acceptLabel: 'Comprar poción (15 puntos)',
    rejectLabel: 'Seguir camino',
  },
  'procedural-spell-introduction': {
    pages: [
      '"¿Alguna vez has querido prenderle fuego a algo sin acercarte?"',
      '"Toma este tomo de rayo de fuego. Vigila tu maná. Lo aprendí por las malas."',
    ],
    acceptLabel: 'Tomar tomo',
    rejectLabel: 'Seguir camino',
  },
  'procedural-card-traveler': {
    pages: [
      '"Vendo cartas. Diez puntos por una al azar. Nada de mirar."',
      '"Puede tocarte algo excelente o profundamente inquietante. Así son las cartas."',
    ],
    acceptLabel: 'Comprar carta (10 puntos)',
    rejectLabel: 'Seguir camino',
  },
  'procedural-retired-guard': {
    pages: [
      '"Sin collar. Bien. Ya no tengo paciencia para asuntos reales."',
      '"He salido a pasear. Ahora nadie me dice dónde ponerme."',
    ],
    acceptLabel: 'Desearle lo mejor',
    rejectLabel: 'Seguir camino',
  },
  'procedural-passing-fisher': {
    pages: [
      '"¿Conoces un buen sitio para pescar por aquí?"',
      '"Ayer pesqué tres peces. Dos escaparon y el tercero resultó ser un zapato."',
    ],
    acceptLabel: 'Desearle suerte',
    rejectLabel: 'Seguir camino',
  },
  'procedural-road-companion': {
    pages: [
      '"¿Te importa si camino contigo un rato? Los caminos son más tranquilos en compañía."',
      '"Hasta el próximo asentamiento. Tengo cosas que hacer."',
    ],
    acceptLabel: 'Viajar juntos',
    rejectLabel: 'Seguir camino',
  },
  'procedural-roadside-brewer': {
    pages: [
      '"Antes vendía remedios milagrosos. Resulta que la gente solo quería curarse."',
      '"Diez años de alquimia y solo pongo etiquetas en frascos."',
    ],
    acceptLabel: 'Escuchar',
    rejectLabel: 'Seguir camino',
  },
  'procedural-retired-bandit': {
    pages: [
      '"Antes asaltaba viajeros. Tenía un cuchillo muy convincente."',
      '"Ahora tengo una rodilla mala igual de convincente. Qué cosas."',
    ],
    acceptLabel: 'Desearle lo mejor',
    rejectLabel: 'Seguir camino',
  },
  'procedural-lost-pilgrim': {
    pages: [
      '"Prometí a los cielos caminar hasta encontrar una respuesta."',
      '"De momento, la respuesta parece ser ampollas."',
    ],
    acceptLabel: 'Desearle suerte',
    rejectLabel: 'Seguir camino',
  },
  'procedural-traveling-companion': {
    pages: [
      '"¿Te importa si camino contigo un rato? El camino es largo en solitario."',
      '"Nada de grandes expediciones. Hasta el próximo pueblo o unas pocas salas."',
    ],
    acceptLabel: 'Caminar juntos',
    rejectLabel: 'Seguir camino',
  },
  'procedural-amateur-wizard': {
    pages: [
      '"Estudio magia. Mi maestro dice que tengo un don natural para generar humo."',
      '"Al parecer el fuego debe ALEJARSE de ti."',
    ],
    acceptLabel: 'Desearle suerte',
    rejectLabel: 'Seguir camino',
  },
  'procedural-roadside-gambler': {
    pages: [
      '"¿Una partida? He tenido una mañana excelente y estadísticamente mi suerte tiene que continuar."',
    ],
    acceptLabel: 'Jugar a las cartas',
    rejectLabel: 'Seguir camino',
  },
  'procedural-former-bandit': {
    pages: [
      '"Antes asaltaba viajeros. Lo dejé. Demasiado caminar, muy pocos asaltos."',
      '"Resulta que caminar es agradable cuando no llevas un armario robado."',
    ],
    acceptLabel: 'Hablar',
    rejectLabel: 'Seguir camino',
  },
  'procedural-royal-theorist': {
    pages: [
      '"¿Has visto al Rey y a la Vieja Serpiente Sabia en la misma sala?"',
      '"¿No? Exacto. Yo tampoco, pero ese no es el punto."',
    ],
    acceptLabel: 'Asentir con educación',
    rejectLabel: 'Seguir camino',
  },
  'procedural-pilgrim-doubt': {
    pages: [
      '"Oigo historias de ángeles que resucitan a gente. ¿Qué harán con alguien que está muy contento de estar muerto?"',
      '"En fin, busco un santuario. Buena suerte ahí fuera."',
    ],
    acceptLabel: 'Desearle lo mejor',
    rejectLabel: 'Seguir camino',
  },
  'procedural-roads-scholar': {
    pages: [
      '"Estoy cartografiando los caminos. Cada vez que creo haber terminado, alguien abre una ruta nueva."',
      '"Tu especie debe tener un gran sentido de la orientación. O una memoria terrible."',
    ],
    acceptLabel: 'Charlar',
    rejectLabel: 'Seguir camino',
  },
  'procedural-tome-reseller': {
    pages: [
      '"Tomo de rayo de fuego, veinticinco puntos. De segunda mano, pero revisé las páginas importantes."',
      '"Las quemaduras ya estaban cuando lo compré."',
    ],
    acceptLabel: 'Comprar tomo (25 puntos)',
    rejectLabel: 'Seguir camino',
  },
  'procedural-secondhand-potioneer': {
    pages: [
      '"Poción curativa, doce puntos. No las fabrico yo, por si preguntabas."',
      '"No, no acepto los frascos vacíos."',
    ],
    acceptLabel: 'Comprar poción (12 puntos)',
    rejectLabel: 'Seguir camino',
  },
  'procedural-traveling-musician': {
    pages: [
      '"Escribo una canción sobre estos caminos. El estribillo es «izquierda, izquierda, no, la otra izquierda»."',
      '"Pareces alguien a quien le han dedicado algún verso."',
    ],
    acceptLabel: 'Escuchar',
    rejectLabel: 'Seguir camino',
  },
  'procedural-insurance-salesman': {
    pages: [
      '"¿Has pensado en un seguro para serpientes? Cubrimos la pérdida repentina de cola, salvo en todas las situaciones en que se suelen perder las colas."',
      '"Ah, sí. Es muy popular en teoría."',
    ],
    acceptLabel: 'Rechazar amablemente',
    rejectLabel: 'Seguir camino',
  },
  'procedural-weary-traveler': {
    pages: [
      '"Buenos días. O buenas tardes. Ya perdí la cuenta."',
      '"Buen día para ir a ninguna parte en particular."',
    ],
    acceptLabel: 'Saludar',
    rejectLabel: 'Seguir camino',
  },
  'goblin-nackle-receipts': {
    pages: [
      'Un goblin está agazapado sobre un libro de cuentas más grande que su torso, mordiendo una esquina con profundo resentimiento profesional.',
      '"Serpiente sin bolsillos. Sin zapatos. ¿Y quiere trato justo? Ja. Mala forma para hacer negocios."',
      '"Toma carta-recibo. No demuestra nada, por eso sirve para todo. Úsala mal, úsala con malicia."',
    ],
    repeatPages: [
      'Nackle agita una hoja húmeda como la bandera de un reino condenado.',
      '"No más papel gratis, barriga larga. Ahora cuesta sangre o dientes."',
    ],
    acceptLabel: 'Tomar carta',
    rejectLabel: 'Sisear',
  },
  'goblin-mott-warning': {
    pages: [
      'Un goblin asoma detrás de un escudo de cocina agrietado, con la sonrisa de quien ve una trampa a punto de dar una lección.',
      '"Serpiente va rápido, serpiente muere plana. Mott lo vio. Mott se rio con respeto."',
      '"Toma migaja brillante de puntos. Compra protección luego. O no. Serpientes muertas son clientes silenciosos."',
    ],
    acceptLabel: 'Tomar migaja',
    rejectLabel: 'Ignorar',
  },
  'goblin-vellum-debt': {
    pages: [
      'Un escribano goblin está junto a un saco de huesos ordenados por tamaño, golpeándose los dientes con una pluma.',
      '"Pasó cosa mala. Sello del registro escapó. Quizá caminó. Quizá robado. Quizá Vellum-Fang lo perdió y nunca admitirá."',
      '"Serpiente encuentra sello y lo trae. Goblins dejan de decir que serpiente es tubo inútil. Quizá."',
    ],
    repeatPages: [
      'Vellum-Fang te mira de reojo como a una deuda que aprendió a caminar.',
      '"Primero sello. Después hablar. Orden civilizado."',
    ],
    acceptLabel: 'Aceptar encargo',
    rejectLabel: 'Rechazar',
  },
  'maribel-cardwright': {
    pages: [
      'Maribel está sentada tras una maleta agrietada llena de cartas pintadas, envueltas en papel encerado y viejas supersticiones.',
      '"Las cartas son honestas como los cuchillos. Solo te arruinan si finges que no tienen filo."',
      '"Toma una. Forma un mazo. Pierde con elegancia y aprende con la dignidad que te quede."',
    ],
    repeatPages: [
      'Maribel da dos golpecitos a la maleta y sonríe como una crupier que oye acercarse una tormenta.',
      '"Otra carta para el camino. No gastes toda tu prudencia en una sola mano."',
    ],
    acceptLabel: 'Tomar carta',
    rejectLabel: 'Pasar',
  },
  'osric-window': {
    pages: [
      'Osric coloca cinco cartas sobre un escudo roto y mide la distancia entre ellas como un cirujano que decide dónde debe doler la historia.',
      '"Muy pocos puntos es cobardía. Demasiados es vanidad. El número correcto es el único con modales."',
      '"Siéntate. Una mesa. Una lección. Si Freak Dennis escucha, que aprenda el miedo mediante la aritmética."',
    ],
    repeatPages: [
      'Osric ya ha repartido las cartas antes de que termines de llegar.',
      '"Otra vez. La ventana solo se abre para las serpientes dispuestas a apuntar."',
    ],
    acceptLabel: 'Jugar',
    rejectLabel: 'Irse',
  },
  'lavender-farmer': {
    pages: [
      'Una figura curtida, con camisa de lino desteñida por el sol, se arrodilla entre flores moradas y tararea una nana para las abejas.',
      '"La lavanda recuerda lo que la serpiente olvida. Cada vez que pasas, su aroma crece; o quizá aprendes a escuchar."',
      '"Tráeme un regalo de paciencia. Una manzana tranquila, algo que no corra ni muerda, y te mostraré lo que enseñan los campos."',
    ],
    repeatPages: [
      'El agricultor se endereza despacio, sacudiéndose el polvo violeta de las rodillas, con la calma de quien no tiene nada que demostrar.',
      '"Los campos no tienen prisa. Tú tampoco deberías. Aunque será más fácil decirlo que hacerlo cuando eres escamas y hambre."',
    ],
    acceptLabel: 'Ofrecer paciencia',
    rejectLabel: 'Escuchar en silencio',
  },
  'wine-merchant': {
    pages: [
      'Una figura rechoncha de labios morados y chaleco de terciopelo está junto a un carro de ánforas, agitando una copa invisible con gravedad teatral.',
      '"¡Ah! ¡Un entendido! O al menos alguien con cuello suficiente para alcanzar las buenas añadas. ¿Has probado alguna vez una uva que contraataca?"',
      '"Necesito una muestra de los viñedos profundos. Abajo, donde las raíces beben de manantiales antiguos. Tráeme una botella que recuerde el sol."',
    ],
    repeatPages: [
      'El mercader bebe teatralmente de una copa vacía y asiente, como si el aire hubiera mejorado.',
      '"Has vuelto. Bien. Las ánforas son pacientes, mi curiosidad no. ¿Encontraste las vides profundas?"',
    ],
    acceptLabel: 'Buscar vides profundas',
    rejectLabel: 'Prefiero sidra',
  },
  'heron-spirit': {
    pages: [
      'Una alta garza gris permanece inmóvil junto a un estanque de piedra, su reflejo quieto pese a la lavanda que se balancea.',
      '"Caminas sobre dos patas y lo llamas progreso. Yo me sostengo sobre una y lo llamo paciencia. Veamos cuál es superior."',
      '"Golpea con certeza, pequeña serpiente. El estanque se ha tragado a muchos que confundieron quietud con debilidad."',
    ],
    repeatPages: [
      'La garza no parpadea. No lo necesita. Lleva esperando más tiempo del que llevas vivo.',
      '"Luchas como una criatura que jamás conoció el silencio. Qué agotador. Qué humano."',
    ],
    acceptLabel: 'Aceptar desafío',
    rejectLabel: 'Dudar',
  },
  'cheese-monger': {
    pages: [
      'Una figura robusta, con barba capaz de alojar una pequeña familia, está tras un mostrador cubierto de quesos en varios estados de maduración.',
      '"¡Ah, una serpiente! Por fin alguien que aprecia la lenta transformación. Tu especie entiende el envejecimiento como ninguna otra."',
      '"Este lleva madurando desde antes de que tu bisabuela tuviera opiniones. Prueba un bocado. Sabe a tiempo y terquedad."',
    ],
    repeatPages: [
      'El quesero corta un trozo de queso tan viejo que suspira al partirse.',
      '"Pareces apreciar la complejidad. Esta rueda ha visto más estaciones que todo tu linaje."',
    ],
    acceptLabel: 'Probar queso curado',
    rejectLabel: 'Pasar con respeto',
  },
  'provençal-poet': {
    pages: [
      'Una figura delgada de camisa azul descolorida está sobre un muro de piedra, tocando un laúd y componiendo versos al viento de lavanda.',
      '"Serpiente, serpiente, enrollada y brillante, dime qué te ofrece hoy el valle soleado."',
      '"Escribo una epopeya. La Gran Serpiente de Provenza. Necesita un verso de valor, o hambre, o ambos."',
    ],
    repeatPages: [
      'El bardo toca un acorde melancólico y observa una mariposa posarse sobre el laúd antes de irse.',
      '"Tu historia ya se escribe. La lavanda registra todo, incluso lo que olvidas."',
    ],
    acceptLabel: 'Compartir historia',
    rejectLabel: 'No soy una musa',
  },
  'third-wave-barista': {
    pages: [
      'Una figura con un delantal más pesado que su orgullo se apoya en un carro de ollas de cobre, leyendo tu aproximación como leen un saco de granos: con preocupación.',
      '"¿Quieres lo de siempre? Eso es un delito en esta ciudad. Aquí hacemos un cold brew de verdad. Diecinueve horas. Con hielo. Con lluvia. Es lo único que mantiene honesta la llovizna."',
      '"Tómalo despacio. La ciudad va a toda prisa para que tú no tengas que ir. La lluvia ya decidió qué velocidad tiene hoy."',
    ],
    repeatPages: [
      'El barista toca la olla con dos dedos y escucha, asintiendo a una frecuencia que no puedes oír.',
      '"Si sigues aquí. El café sigue mejorando por rencor. Tú también deberías."',
    ],
    acceptLabel: 'Toma el café',
    rejectLabel: 'Que te mojes, que te vayas',
    rewardScore: 12,
  },
  'flying-fishmonger': {
    pages: [
      'Un vendedor de hombros anchos se planta tras un mostrador mojado, con el viento a la espalda, y lanza un pescado plateado en un arco perfecto sobre tu cabeza. Aterriza, imposible, en una caja.',
      '"Atrapa uno, serpiente. Ni red ni anzuelo. El pez del estuario, el pez del aire. Tienes cuatro segundos y un par de ojos. Hazlos contar."',
    ],
    repeatPages: [
      'El pescadero sonríe con la confianza mojada de alguien que nunca se ha fallado un lanzamiento.',
      '"Hoy va lento. La lluvia lo pone todo lento. Vuelve cuando el sol recuerde para qué sirve."',
    ],
    acceptLabel: 'Jugar a atrapar',
    rejectLabel: 'Seguir caminando',
    rewardScore: 18,
  },
  'grunge-musician': {
    pages: [
      'Un encorvado con camisa de franela se apoya contra un muro de ladrillo con un amplificador reventado, con cara de haber estado esperando que la lluvia pidiera disculpas por algo.',
      '"Teníamos una banda. Tres acordes. El nombre era un olor, no una palabra -- en los funerales todavía lo meten mal. Me fui de la banda antes de que la banda se fuera de mí. La lluvia y yo nos entendíamos mejor."',
      '"Toca fuerte, toca suave, toca mal. La ciudad estará lloviendo igual. Eso es lo que importa."',
    ],
    repeatPages: [
      'El músico rasguea tres acordes, se detiene y mira el charco como si le debiera alquiler.',
      '"La misma canción. Lluvia nueva. Te sorprendería lo mucho que cambia."',
    ],
    acceptLabel: 'Asentir con respeto',
    rejectLabel: 'No mirar',
    rewardScore: 15,
  },
  'salmon-watcher': {
    pages: [
      'Una figura mayor se planta junto a la escalera de peces con prismáticos y la paciencia de un faro, viendo cómo sube la línea plateada.',
      '"¿Alguna vez viste a un millón de personas ver a un pez? Nosotros sí. Cada primavera, todos, plantados en la llovizna, y al pez no le importa. Es la relación más honesta que conozco."',
      '"Mira subir a uno. Entonces entenderás la mitad de esta ciudad. La otra mitad es el café."',
    ],
    repeatPages: [
      'El observador toca suavemente los prismáticos y los baja, satisfecho.',
      '"Sigue subiendo. Siempre sube. Por eso volvemos."',
    ],
    acceptLabel: 'Mirar juntos',
    rejectLabel: 'Seguir de largo',
    rewardScore: 12,
  },
  'orca-pod': {
    pages: [
      'Una forma negra como una respiración contenida pasa junto al muro marino, inmensa y sin prisa, y la lluvia parece organizarse alrededor de su estela.',
      '"No saludes. No hagas aspavientos. Ya han visto a gente como tú y tomaron notas. Quédate quieto y te dejarán ser testigo."',
      '"Una de ellas asoma. Te mira como mira un faro a un barco. Eres más pequeño de lo que crees, y el agua lo recuerda todo."',
    ],
    repeatPages: [
      'La estela sigue ondulando. Gaviotas dan vueltas en una discusión nerviosa.',
      '"Fueron por el camino largo. Siempre lo hacen. El estuario es más grande de lo que parece, y ellos también."',
    ],
    acceptLabel: 'Quedarse quieto',
    rejectLabel: 'Darle sitio al agua',
    rewardScore: 25,
  },
  'rain-poet': {
    pages: [
      'Una figura bajo un paraguas amarillo se sienta en un banco que milagrosamente está seco, escribiendo en una libreta pequeña con la seriedad de una tabla de mareas.',
      '"La gente dice que aquí siempre llueve. Incorrecto. Llovizna. La lluvia es un evento; la llovizna es una vecina. La ciudad nunca se seca, solo cambia el volumen."',
      '"Escribo una línea por cada pulgada de cielo gris. Estás parado sobre mi última estrofa. Cuidado con los charcos: son load-bearing."',
    ],
    repeatPages: [
      'El poeta levanta la libreta sin mirar, mostrando una página de frases pequeñas y cuidadosas.',
      '"Tú otra vez. La lluvia tiene opiniones sobre los clientes habituales. Yo también."',
    ],
    acceptLabel: 'Dejar una línea',
    rejectLabel: 'Dar la vuelta a la estrofa',
    rewardScore: 10,
  },
  'monorail-commuter': {
    pages: [
      'Un viajante con un café de papel y un boleto de una feria mundial que terminó hace sesenta años ve llegar el monorail retro-cool deslizándose desde la nada.',
      '"Monté el día que abrió. Monté el martes pasado. Mismo carro, misma ventana, misma lluvia. Aquí el futuro llega a horario; lo que llega temprano es el café."',
    ],
    repeatPages: [
      'El viajante toma un sorbo, mira por la ventana, toma otro, como si el skyline pudiera perder su parada.',
      '"Llegarás a tu parada. Todo en esta ciudad llega, al final. Hasta la lluvia, al final."',
    ],
    acceptLabel: 'Montar juntos',
    rejectLabel: 'Verlo pasar',
    rewardScore: 10,
  },
} as const;
