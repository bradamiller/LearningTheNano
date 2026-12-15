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

// Statement blocks
const dashboardStart = () => '<block type="xrp_dashboard_start_all"></block>';
const waitButton = () => '<block type="xrp_wait_for_button_press"></block>';
const stopMotors = () => '<block type="xrp_stop_motors"></block>';
const setEffort = (l, r) => `<block type="xrp_seteffort">${val('LEFT', num(l))}${val('RIGHT', num(r))}</block>`;
const turn = (degrees, effort) =>
  `<block type="xrp_turn_effort">${val('degrees', typeof degrees === 'string' ? degrees : num(degrees))}${val('effort', num(effort))}</block>`;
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

const DIST = sensor('xrp_getsonardist');
const LEFT = sensor('xrp_l_refl');
const nearWall = compare('LT', DIST, 28);
const onLine = compare('GT', LEFT, 0.5);

const PROGRAMS = {
  // Lessons 3-1 and 4-1: stream the sensors to the dashboard until the button is pressed
  'sensor-dashboard': program(dashboardStart(), waitButton()),

  // Lesson 3-1: the rangefinder ladder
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
};

export default PROGRAMS;
