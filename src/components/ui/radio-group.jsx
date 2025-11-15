import React from "react";

export function RadioGroup({ value, onValueChange, children }) {
  return <div>{React.Children.map(children, child => {
    return React.cloneElement(child, {
      checked: child.props.value === value,
      onChange: () => onValueChange(child.props.value)
    });
  })}</div>;
}

export function RadioGroupItem({ id, value, checked, onChange }) {
  return (
    <input
      type="radio"
      id={id}
      name={id.split("-")[0]}
      value={value}
      checked={checked}
      onChange={onChange}
      className="accent-black"
    />
  );
}
