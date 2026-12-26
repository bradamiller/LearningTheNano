/**
 * The XRPCode blocks used in lessons, registered on a Blockly instance so
 * <BlocklyView> can draw them exactly the way XRPCode does.
 *
 * Copied from XRPCode (Open-STEM/XRPWeb, src/components/blockly/xrp_blocks.js,
 * GPL-3.0, same license as this site), with the English labels from its
 * src/utils/i18n/locales/en/blockly.json written in. Add more blocks here as
 * lessons need them, copying the definition from that file.
 */

const MSG = {
  XRP_STRAIGHT: 'Straight',
  XRP_CM: 'cm:',
  XRP_EFFORT: 'Effort:',
  XRP_TURN_DEG: 'Turn  Deg:',
  XRP_SET_EFFORT: 'Set effort',
  XRP_LEFT: 'Left',
  XRP_RIGHT: 'Right',
  XRP_ARCADE: 'Arcade',
  XRP_STRAIGHT_LABEL: 'Straight:',
  XRP_TURN: 'Turn:',
  XRP_STOP_MOTORS: 'Stop motors',
  XRP_SONAR_DISTANCE: 'Sonar distance (cm)',
  XRP_LEFT_REFLECTANCE: 'Left reflectance (%)',
  XRP_RIGHT_REFLECTANCE: 'Right reflectance (%)',
  XRP_MIDDLE_REFLECTANCE: 'Middle reflectance (%)',
  XRP_USER_BUTTON: 'User button',
  XRP_WAIT_FOR_BUTTON: 'Wait for button press',
  XRP_SLEEP: 'Sleep:',
  XRP_DASHBOARD_START_ALL: 'Dashboard start all',
  XRP_DASHBOARD_STOP_ALL: 'Dashboard stop all',
  XRP_LED_ON: 'LED on',
  XRP_LED_OFF: 'LED off',
  XRP_JOYSTICK: 'Joystick:',
  XRP_BUTTON: 'Button:',
  XRP_PRESSED: 'Pressed',
};

// XRPCode's light "modern" theme (XRPWeb src/components/blockly.tsx).
const STYLE = (p, s, t) => ({colourPrimary: p, colourSecondary: s, colourTertiary: t});
const THEME_STYLES = {
  colour_blocks: STYLE('#a5745b', '#dbc7bd', '#845d49'),
  list_blocks: STYLE('#745ba5', '#c7bddb', '#5d4984'),
  logic_blocks: STYLE('#5b80a5', '#bdccdb', '#496684'),
  loop_blocks: STYLE('#5ba55b', '#bddbbd', '#498449'),
  math_blocks: STYLE('#5b67a5', '#bdc2db', '#495284'),
  procedure_blocks: STYLE('#995ba5', '#d6bddb', '#7a4984'),
  text_blocks: STYLE('#5ba58c', '#bddbd1', '#498470'),
  variable_blocks: STYLE('#a55b99', '#dbbdd6', '#84497a'),
  variable_dynamic_blocks: STYLE('#a55b99', '#dbbdd6', '#84497a'),
  hat_blocks: {...STYLE('#a55b99', '#dbbdd6', '#84497a'), hat: 'cap'},
};

function statement(B, name, label, colour) {
  B.Blocks[name] = {
    init() {
      this.appendDummyInput().appendField(label);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(colour);
    },
  };
}

function reporter(B, name, label, colour) {
  B.Blocks[name] = {
    init() {
      this.appendDummyInput().appendField(label);
      this.setOutput(true, null);
      this.setColour(colour);
    },
  };
}

export function registerXrpBlocks(B) {
  if (B.__xrpRegistered) return B.__xrpTheme;
  B.__xrpRegistered = true;

  B.Blocks.xrp_straight_effort = {
    init() {
      this.appendValueInput('dist').setCheck('Number').appendField(MSG.XRP_STRAIGHT).appendField(MSG.XRP_CM);
      this.appendValueInput('effort').setCheck('Number').appendField(MSG.XRP_EFFORT);
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(10);
    },
  };
  B.Blocks.xrp_turn_effort = {
    init() {
      this.appendValueInput('degrees').setCheck('Number').appendField(MSG.XRP_TURN_DEG);
      this.appendValueInput('effort').setCheck('Number').appendField(MSG.XRP_EFFORT);
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(10);
    },
  };
  B.Blocks.xrp_seteffort = {
    init() {
      this.appendDummyInput().appendField(MSG.XRP_SET_EFFORT);
      this.appendValueInput('LEFT').setCheck('Number').appendField(MSG.XRP_LEFT + ':');
      this.appendValueInput('RIGHT').setCheck('Number').appendField(MSG.XRP_RIGHT + ':');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(10);
    },
  };
  B.Blocks.xrp_arcade = {
    init() {
      this.appendDummyInput().appendField(MSG.XRP_ARCADE);
      this.appendValueInput('STRAIGHT').setCheck('Number').appendField(MSG.XRP_STRAIGHT_LABEL);
      this.appendValueInput('TURN').setCheck('Number').appendField(MSG.XRP_TURN);
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(10);
    },
  };
  B.Blocks.xrp_sleep = {
    init() {
      this.appendDummyInput().appendField(MSG.XRP_SLEEP);
      this.appendValueInput('TIME').setCheck('Number');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(200);
    },
  };

  statement(B, 'xrp_stop_motors', MSG.XRP_STOP_MOTORS, 10);
  statement(B, 'xrp_wait_for_button_press', MSG.XRP_WAIT_FOR_BUTTON, 150);
  statement(B, 'xrp_led_on', MSG.XRP_LED_ON, 150);
  statement(B, 'xrp_led_off', MSG.XRP_LED_OFF, 150);
  statement(B, 'xrp_dashboard_start_all', MSG.XRP_DASHBOARD_START_ALL, '#0080ff');
  statement(B, 'xrp_dashboard_stop_all', MSG.XRP_DASHBOARD_STOP_ALL, '#0080ff');
  reporter(B, 'xrp_getsonardist', MSG.XRP_SONAR_DISTANCE, 90);
  reporter(B, 'xrp_l_refl', MSG.XRP_LEFT_REFLECTANCE, 90);
  reporter(B, 'xrp_r_refl', MSG.XRP_RIGHT_REFLECTANCE, 90);
  reporter(B, 'xrp_m_refl', MSG.XRP_MIDDLE_REFLECTANCE, 90);
  reporter(B, 'xrp_button_pressed', MSG.XRP_USER_BUTTON, 150);

  // Gamepad. The keyboard's W, A, S and D fill in for the left stick (Y1 and X1).
  B.Blocks.xrp_gp_get_value = {
    init() {
      this.appendDummyInput().appendField(MSG.XRP_JOYSTICK).appendField(
        new B.FieldDropdown(['X1', 'X2', 'Y1', 'Y2'].map((v) => [v, v])), 'GPVALUE');
      this.setOutput(true, null);
      this.setColour('#ff9248');
    },
  };
  B.Blocks.xrp_gp_button_pressed = {
    init() {
      this.appendDummyInput().appendField(MSG.XRP_BUTTON).appendField(
        new B.FieldDropdown([
          ['A', 'BUTTON_A'], ['B', 'BUTTON_B'], ['X', 'BUTTON_X'], ['Y', 'BUTTON_Y'],
          ['Bumper Left', 'BUMPER_L'], ['Bumper Right', 'BUMPER_R'],
          ['Trigger Left', 'TRIGGER_L'], ['Trigger Right', 'TRIGGER_R'],
          ['Back', 'BACK'], ['Start', 'START'],
          ['D-PAD Up', 'DPAD_UP'], ['D-PAD Down', 'DPAD_DN'],
          ['D-PAD Left', 'DPAD_L'], ['D-PAD Right', 'DPAD_R'],
        ]), 'GPBUTTON').appendField(MSG.XRP_PRESSED);
      this.setOutput(true, null);
      this.setColour('#ff9248');
    },
  };

  B.__xrpTheme = B.Theme.defineTheme('xrpModern', {
    base: B.Themes.Classic,
    blockStyles: THEME_STYLES,
    componentStyles: {workspaceBackgroundColour: '#ffffff'},
    name: 'xrpModern',
  });
  return B.__xrpTheme;
}
