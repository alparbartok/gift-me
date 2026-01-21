// Stub for react-dom to satisfy @react-aria/utils in React Native
// This is needed because @gluestack-ui/themed has dependencies that
// import from react-dom, which doesn't exist in React Native

module.exports = {
  // Stub out commonly used exports
  findDOMNode: () => null,
  render: () => {},
  unmountComponentAtNode: () => {},
  createPortal: (children) => children,
  flushSync: (fn) => fn(),
};
