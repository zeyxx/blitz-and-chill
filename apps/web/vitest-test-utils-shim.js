// Shim for react-dom/test-utils in React 19
// @testing-library/react tries to import this but it doesn't exist in React 19
// This module provides the minimal API needed (act function)
const React = require('react');

module.exports = {
  act: React.act || function act(callback) {
    callback();
  },
};
