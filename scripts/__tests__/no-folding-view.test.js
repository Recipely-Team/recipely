const { RuleTester } = require('eslint');
const rule = require('../../eslint-rules/no-folding-view');

const tester = new RuleTester({
  languageOptions: { ecmaVersion: 2022, sourceType: 'module', parserOptions: { ecmaFeatures: { jsx: true } } },
});

const styles = 'const styles = StyleSheet.create({ faded: { opacity: 0.4 }, plain: { padding: 4 } });';
const folds = [{ messageId: 'folds' }];

// The row that blanked the app when a photo was read before its checklist finished.
tester.run('a checklist row that lights up keeps its own view', rule, {
  valid: [
    '<View collapsable={false} style={[row, { opacity: isDone ? 1 : 0.4 }]} />',
    '<View style={{ opacity: opacities.full }} />',
    '<View style={{ transform: [{ rotate: `${ANGLE}deg` }] }} />',
    '<View style={{ opacity: TRACK_OPACITY, zIndex: 2 }} />',
    '<View style={{ backgroundColor: isDone ? green : grey }} />',
    '<Animated.View style={{ opacity: isDone ? 1 : 0.4 }} />',
    `<View style={[styles.faded, isDone ? styles.plain : null]} />; ${styles}`,
    '<View pointerEvents="none" accessible />',
    { code: '<View style={{ opacity: isDone ? 1 : 0.4 }} />', filename: 'banner.web.tsx' },
  ],
  invalid: [
    { code: '<View style={[row, { opacity: isDone ? 1 : 0.4 }]} />', errors: folds },
    { code: '<View style={{ opacity: fade }} />', errors: folds },
    { code: '<View style={{ opacity: vm.opacity }} />', errors: folds },
    { code: '<View style={{ transform: [{ rotate: `${angle}deg` }] }} />', errors: folds },
    { code: '<View collapsable style={{ opacity: fade }} />', errors: folds },
    { code: '<View collapsable={true} style={{ opacity: fade }} />', errors: folds },
    { code: '<View style={{ transform: [{ scale: isOpen ? 1 : 0.9 }] }} />', errors: folds },
    { code: `<View style={[row, isBusy && styles.faded]} />; ${styles}`, errors: folds },
    { code: '<View style={isBusy ? { zIndex: 2 } : row} />', errors: folds },
    { code: "<View pointerEvents={isOpen ? 'auto' : 'none'} />", errors: folds },
    { code: '<View accessibilityElementsHidden={!isOpen} />', errors: folds },
  ],
});
