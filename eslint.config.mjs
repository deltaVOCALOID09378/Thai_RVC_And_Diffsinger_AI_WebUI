import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', 'tools/**/*', 'RVCRealtimeVST/**/*'],
  },
  firebaseRulesPlugin.configs['flat/recommended'],
];
