/**
 * Block programs drawn by <BlocklyView program="name" />, written as Blockly
 * XML with the small helpers below. Each program is what a student builds in
 * XRPCode: same blocks, same numbers.
 */

const num = (n) => `<shadow type="math_number"><field name="NUM">${n}</field></shadow>`;
const numBlock = (n) => `<block type="math_number"><field name="NUM">${n}</field></block>`;
const val = (name, inner) => `<value name="${name}">${inner}</value>`;

// Chain statement blocks: each one goes in the <next> of the one before.
function stack(blocks) {
  if (!blocks.length) return '';
  const [first, ...rest] = blocks;
  const tail = rest.length ? `<next>${stack(rest)}</next>` : '';
  return first.replace(/<\/block>$/, `${tail}</block>`);
}
const program = (...blocks) =>
  `<xml xmlns="https://developers.google.com/blockly/xml">${stack(blocks).replace('<block ', '<block x="0" y="0" ')}</xml>`;

// Several stacks in one picture (a function definition and the main program).
// BlocklyView tidies them into a column, so the positions here only set order.
const programs = (vars, ...stacks) =>
  `<xml xmlns="https://developers.google.com/blockly/xml">${
    vars.length ? `<variables>${vars.map((v) => `<variable id="v_${v}">${v}</variable>`).join('')}</variables>` : ''
  }${stacks.map((st, k) => stack(st).replace('<block ', `<block x="0" y="${k * 220}" `)).join('')}</xml>`;

// Statement blocks
const dashboardStart = () => '<block type="xrp_dashboard_start_all"></block>';
const waitButton = () => '<block type="xrp_wait_for_button_press"></block>';
const stopMotors = () => '<block type="xrp_stop_motors"></block>';
const setEffort = (l, r) => `<block type="xrp_seteffort">${val('LEFT', num(l))}${val('RIGHT', num(r))}</block>`;
const sleep = (seconds) => `<block type="xrp_sleep">${val('TIME', num(seconds))}</block>`;
const turn = (degrees, effort) =>
  `<block type="xrp_turn_effort">${val('degrees', typeof degrees === 'string' ? degrees : num(degrees))}${val('effort', num(effort))}</block>`;
const straight = (cm, effort = 0.5) =>
  `<block type="xrp_straight_effort">${val('dist', typeof cm === 'string' ? cm : num(cm))}${val('effort', num(effort))}</block>`;
const repeat = (times, body) =>
  `<block type="controls_repeat_ext">${val('TIMES', typeof times === 'string' ? times : num(times))}<statement name="DO">${stack(body)}</statement></block>`;
// Your own blocks: a function definition (no return) and a call to it.
const define = (name, args, body) =>
  `<block type="procedures_defnoreturn"><mutation>${args.map((a) => `<arg name="${a}" varid="v_${a}"></arg>`).join('')}</mutation><field name="NAME">${name}</field><statement name="STACK">${stack(body)}</statement></block>`;
const call = (name, args = {}) =>
  `<block type="procedures_callnoreturn"><mutation name="${name}">${Object.keys(args).map((a) => `<arg name="${a}"></arg>`).join('')}</mutation>${
    Object.values(args).map((v, k) => val(`ARG${k}`, numBlock(v))).join('')}</block>`;
const getVar = (v) => `<block type="variables_get"><field name="VAR" id="v_${v}">${v}</field></block>`;
const divide = (a, b) =>
  `<block type="math_arithmetic"><field name="OP">DIVIDE</field>${val('A', num(a))}${val('B', b)}</block>`;
const repeatUntil = (cond, body = []) =>
  `<block type="controls_whileUntil"><field name="MODE">UNTIL</field>${val('BOOL', cond)}${
    body.length ? `<statement name="DO">${stack(body)}</statement>` : ''}</block>`;
const forever = (body) =>
  `<block type="controls_whileUntil"><field name="MODE">WHILE</field>${val('BOOL',
    '<block type="logic_boolean"><field name="BOOL">TRUE</field></block>')}<statement name="DO">${stack(body)}</statement></block>`;

const ifElse = (cond, thenBody, elseBody) =>
  `<block type="controls_if"><mutation else="1"></mutation>${val('IF0', cond)}<statement name="DO0">${stack(thenBody)}</statement><statement name="ELSE">${stack(elseBody)}</statement></block>`;

// Value blocks
const sensor = (type) => `<block type="${type}"></block>`;
const compare = (op, left, right) =>
  `<block type="logic_compare"><field name="OP">${op}</field>${val('A', left)}${val('B', numBlock(right))}</block>`;
const randomInt = (from, to) =>
  `<block type="math_random_int">${val('FROM', num(from))}${val('TO', num(to))}</block>`;

// Math: a op b, where a and b are blocks (or numbers, drawn as number shadows).
const arith = (op, a, b) =>
  `<block type="math_arithmetic"><field name="OP">${op}</field>${val('A', typeof a === 'number' ? num(a) : a)}${
    val('B', typeof b === 'number' ? num(b) : b)}</block>`;
const arcade = (straightBlock, turnBlock) =>
  `<block type="xrp_arcade">${val('STRAIGHT', typeof straightBlock === 'number' ? num(straightBlock) : straightBlock)}${val('TURN', typeof turnBlock === 'number' ? num(turnBlock) : turnBlock)}</block>`;

// Gamepad: a stick value (X1, Y1, X2, Y2) and a button. Print is Blockly's own block.
const joystick = (axis) => `<block type="xrp_gp_get_value"><field name="GPVALUE">${axis}</field></block>`;
const gpButton = (name) => `<block type="xrp_gp_button_pressed"><field name="GPBUTTON">${name}</field></block>`;
const print = (block) => `<block type="text_print">${val('TEXT', block)}</block>`;

const DIST = sensor('xrp_getsonardist');
// Set effort with the same block in both wheels (the second is a copy).
const effortBoth = (block) =>
  `<block type="xrp_seteffort">${val('LEFT', block)}${val('RIGHT', block)}</block>`;
const LEFT = sensor('xrp_l_refl');
const RIGHT = sensor('xrp_r_refl');
const nearWall = compare('LT', DIST, 28);
const onLine = compare('GT', LEFT, 0.5);

const PROGRAMS = {
  // Lesson 1-4: driving shapes
  'shape-straight': program(waitButton(), straight(20)),
  'shape-straight-turn': program(waitButton(), straight(20), turn(90, 0.5)),
  'shape-square-long': program(
    waitButton(),
    straight(20), turn(90, 0.5), straight(20), turn(90, 0.5),
    straight(20), turn(90, 0.5), straight(20), turn(90, 0.5),
  ),
  'shape-square-repeat': program(waitButton(), repeat(4, [straight(20), turn(90, 0.5)])),
  'shape-triangle-repeat': program(waitButton(), repeat(3, [straight(20), turn(120, 0.5)])),
  'shape-three-triangles-copied': program(
    waitButton(),
    repeat(3, [straight(20), turn(120, 0.5)]),
    repeat(3, [straight(20), turn(120, 0.5)]),
    repeat(3, [straight(20), turn(120, 0.5)]),
  ),
  'shape-three-squares-copied': program(
    waitButton(),
    repeat(4, [straight(20), turn(90, 0.5)]),
    repeat(4, [straight(20), turn(90, 0.5)]),
    repeat(4, [straight(20), turn(90, 0.5)]),
  ),
  'shape-square-function': programs(
    [],
    [define('square', [], [repeat(4, [straight(20), turn(90, 0.5)])])],
    [waitButton(), call('square'), call('square'), call('square')],
  ),
  'shape-triangle-function': programs(
    [],
    [define('triangle', [], [repeat(3, [straight(20), turn(120, 0.5)])])],
    [waitButton(), call('triangle'), call('triangle'), call('triangle')],
  ),
  'shape-triangle-side-length': programs(
    ['side_length'],
    [define('triangle', ['side_length'], [repeat(3, [straight(getVar('side_length')), turn(120, 0.5)])])],
    [waitButton(), call('triangle', {side_length: 20}), call('triangle', {side_length: 30}), call('triangle', {side_length: 40})],
  ),
  'shape-polygon-function': programs(
    ['sides', 'side_length'],
    [define('polygon', ['sides', 'side_length'], [
      repeat(getVar('sides'), [straight(getVar('side_length')), turn(divide(360, getVar('sides')), 0.5)]),
    ])],
    [
      waitButton(),
      call('polygon', {sides: 4, side_length: 30}),
      call('polygon', {sides: 3, side_length: 30}),
      call('polygon', {sides: 6, side_length: 20}),
      call('polygon', {sides: 8, side_length: 15}),
    ],
  ),

  // Lesson 2-1: motors and effort
  'effort-forward': program(waitButton(), setEffort(0.5, 0.5), sleep(2)),
  'effort-out-and-back': program(waitButton(), setEffort(0.5, 0.5), sleep(2), setEffort(-0.5, -0.5), sleep(2)),
  'arcade-curve-left': program(waitButton(), arcade(0.5, 0.3), sleep(3)),

  // Lessons 3-1 and 4-1: stream the sensors to the dashboard until the button is pressed
  'sensor-dashboard': program(dashboardStart(), waitButton()),

  // Lesson 3-1: the rangefinder ladder
  // Pieces students build from; the finished programs below are for teachers.
  'range-until': program(repeatUntil(nearWall)),
  'range-choose': program(ifElse(nearWall, [], [])),
  'range-stop': program(waitButton(), setEffort(0.5, 0.5), repeatUntil(nearWall), stopMotors()),
  'range-turn-around': program(
    waitButton(),
    forever([ifElse(nearWall, [turn(180, 0.5)], [setEffort(0.5, 0.5)])]),
  ),
  'range-random': program(
    waitButton(),
    forever([ifElse(nearWall, [turn(randomInt(135, 225), 0.5)], [setEffort(0.5, 0.5)])]),
  ),

  // Lesson 4-1: the same ladder with the line sensor
  'line-stop': program(waitButton(), setEffort(0.5, 0.5), repeatUntil(onLine), stopMotors()),
  'line-turn-around': program(
    waitButton(),
    forever([ifElse(onLine, [turn(180, 0.5)], [setEffort(0.5, 0.5)])]),
  ),
  'line-random': program(
    waitButton(),
    forever([ifElse(onLine, [turn(randomInt(135, 225), 0.5)], [setEffort(0.5, 0.5)])]),
  ),

  // Lesson 3-2: stop at a setpoint. error = Distance - 28, effort = error x gain
  'range-error': program(arith('MINUS', DIST, 28)),
  'range-effort': program(arith('MULTIPLY', arith('MINUS', DIST, 28), 0.05)),
  'range-pstop': program(
    waitButton(),
    forever([effortBoth(arith('MULTIPLY', arith('MINUS', DIST, 28), 0.05))]),
  ),

  // Lesson 4-2: one sensor on the line's edge. error = Left reflectance - setpoint
  'line-error-one': program(arith('MINUS', LEFT, 0.5)),
  'line-turn-one': program(arith('MULTIPLY', arith('MINUS', LEFT, 0.5), 1)),
  'line-follow-one': program(
    waitButton(),
    forever([arcade(0.3, arith('MULTIPLY', arith('MINUS', LEFT, 0.5), 1))]),
  ),

  // Lesson 4-3: two sensors. error = Left reflectance - Right reflectance
  'line-error-two': program(arith('MINUS', LEFT, RIGHT)),
  'line-follow-two': program(
    waitButton(),
    forever([arcade(0.3, arith('MULTIPLY', arith('MINUS', LEFT, RIGHT), 2))]),
  ),

  // Lesson 6-1: a driver's controls. Back is the 9 key when there is no gamepad.
  'gp-print': program(repeatUntil(gpButton('BACK'), [print(joystick('Y1')), sleep(0.2)])),
  'gp-drive': program(
    repeatUntil(gpButton('BACK'), [arcade(joystick('Y1'), joystick('X1'))]),
    stopMotors(),
  ),
  'gp-drive-half': program(
    repeatUntil(gpButton('BACK'), [
      arcade(arith('MULTIPLY', joystick('Y1'), 0.5), arith('MULTIPLY', joystick('X1'), 0.5)),
    ]),
    stopMotors(),
  ),
};

export default PROGRAMS;
