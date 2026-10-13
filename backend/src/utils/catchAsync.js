const catchAsync = (fn) => {
  return (...args) => {
    const next = args[args.length - 1];
    fn(...args).catch(next);
  };
};


module.exports = catchAsync;