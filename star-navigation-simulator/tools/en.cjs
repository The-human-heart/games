// Source phrases are translation keys. Replace in one pass so shorter keys
// cannot change longer ones. The release build rejects untranslated text.
const phrases={
  'lang="ru"':'lang="en"', "'ru'":"'en-US'",
  'Тренажёр звёздной навигации':'Celestial Navigation Trainer',
  'Обзор неба':'Explore','Тренировка':'Training','Сбросить полёт':'Reset flight',
  'Как управлять':'Help and controls','Упражнение':'Exercise',
  'Поиск созвездия':'Find a constellation','Возврат на курс':'Recover heading',
  'Свой курс':'My heading','Подсказка':'Hint','Новое задание':'New exercise',
  'Перейти к созвездию':'Go to constellation','Найти созвездие':'Find a constellation',
  'Запомнить ориентацию корабля и начать тренировку возврата':'Save your orientation and practice restoring it',
  'Предельная звёздная величина':'Limiting magnitude',
  'Чем выше предел, тем более слабые звёзды видны':'Raise the limit to show fainter stars',
  'До 6,5ᵐ':'Up to 6.5ᵐ','До 7,4ᵐ':'Up to 7.4ᵐ','До ':'Up to ',
  'Отметить звёзды фигур созвездий':'Mark the stars in constellation patterns',
  'Метки':'Markers','Линии':'Lines','Названия':'Labels','Сетка':'Grid','Прицел':'Reticle',
  '3 вида':'3 views','1 вид':'1 view','Управление полётом':'Flight controls',
  'Координаты корабля':'Ship position','Путь:':'Distance:','Обнулить скорости':'Stop motion',
  'Закрыть':'Close','Носовой':'Forward','Левый борт':'Port','Правый борт':'Starboard',
  'Кормовой':'Aft','Верхний':'Up','Нижний':'Down','Иллюминатор':'Window',
  'В основной вид':'Make main view','Чистое небо на весь экран (F)':'Full-screen sky (F)',
  'Отдалить':'Zoom out','Приблизить':'Zoom in','Показать три вида':'Show three views',
  'Оставить основной вид':'Show main view only',
  'Рыскание':'Yaw','Тангаж':'Pitch','Крен':'Roll','Скорость':'Speed',
  'влево':'left','вправо':'right','вниз':'down','вверх':'up','назад':'reverse','вперёд':'forward',
  'км/с':'km/s','°/с':'°/s','км':'km',' ч':' h','Пауза':'Pause','Старт':'Start',
  'Положение от точки старта':'Position relative to launch','Удаление:':'Displacement:',
  'X направлена к RA 0 ч, Y — к RA 6 ч на экваторе, Z — к северному полюсу мира.':'X points to RA 0 h and Y to RA 6 h on the celestial equator. Z points to the north celestial pole.',
  'Скорость задана вдоль носа корабля. Звёзды считаются бесконечно далёкими: перелёт меняет положение, но не рисунок неба. Координаты рассчитаны по движению, а не по звёздам.':'The ship travels along its forward axis. Stars are modeled at infinite distance, so travel changes your position but not the star pattern. Position is calculated from motion, not from the stars.',
  'Верно!':'Correct!','Это ':'You selected ','звезда без обозначения созвездия':'an unassigned star',
  'Попробуйте ещё.':'Try again.','Звёздная величина:':'Apparent magnitude:',
  'Верните <b>нос и верх</b> корабля в запомненное положение. Допуск 3°.':'Restore the saved <b>heading and roll</b> to within 3°.',
  'Наведите нос на':'Point the nose at',', север вверх. Допуск 3°.':', with north up. Tolerance: 3°.',
  'Найдите':'Find','и нажмите на звезду этого созвездия.':'and select one of its stars.',
  'Курс восстановлен! Нос:':'Orientation restored! Forward error:', '°, верх:':'°, up error:',
  'От носа:':'From the nose:','Цель в центре носового окна':'Target centered in the forward window'
}
const help=`Celestial navigation',\`
  <p><b>F</b> starts flight with the main view filling the screen. All guides are hidden. Press Esc or F, double-click or double-tap to return.</p>
  <p><b>Start</b> applies the rates set by the sliders. R stops all motion. Space starts or pauses flight when no button or list has focus.</p>
  <p>Drag the sky in any window to turn the ship. Scroll to zoom. Select a star for details or choose a constellation to point the nose toward it.</p>
  <p><b>My heading</b> saves your orientation for this session, then turns the ship away. Use the stars to find your way back. Select Hint for directions.</p>
  <p><b>A/D</b> yaw, <b>W/S</b> pitch, <b>Q/E</b> roll. Hold Shift for fine adjustments. You can turn while paused. <b>Z/X</b> move backward and forward during flight.</p>
  <p>RA is the right ascension of the view center in hours. DEC is declination in degrees. At zero roll, celestial north is up in the forward window. Select Distance to see your position.</p>
  <p><b>6.5ᵐ</b> approximates naked-eye visibility under a dark sky. Lower the limit to hide faint stars. Magnitude-based brightness is compressed for the screen. Atmospheric effects and diffuse Milky Way light are not simulated.</p>
  <p><b>Markers</b> circle stars in the selected pattern or all patterns if none is selected.</p>
  <p>On a touch screen, drag with one finger to turn. Pinch to zoom and twist two fingers to rotate the view.</p>
  <details><summary>Privacy</summary><p>StarMap has no accounts, ads or analytics. It does not send personal or training data to the developer. Flight state and saved orientation are held in memory until restart. The store handles purchases and refunds under its own policies.</p></details>
  <details><summary>Sources and licenses</summary><p>D3-Celestial 0.7.35 · XHIP (Anderson & Francis, 2012) · boundaries by Davenhall & Leggett (1989) · IAU · Stellarium and Wikipedia. Data selected and converted for StarMap. For training only, not for real navigation.</p><pre id="notices"></pre></details>`
const keys=Object.keys(phrases).sort((a,b)=>b.length-a.length)
const pattern=new RegExp(keys.map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'),'g')
module.exports=source=>source
  .replace(/Звёздная навигация',`[\s\S]*?<pre id="notices"><\/pre><\/details>/,()=>help)
  .replace(pattern,key=>phrases[key])
