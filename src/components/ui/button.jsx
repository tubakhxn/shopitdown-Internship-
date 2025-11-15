import React from "react";

export function Button({ 
  children, 
  className = "", 
  variant = "default",
  size = "default",
  ...props 
}) {
  const baseClasses = "px-4 py-2 rounded-md transition font-medium";
  
  const variantClasses = {
    default: "bg-black text-white hover:bg-gray-800",
    outline: "border border-gray-300 bg-white text-gray-700 hover:bg-gray-50",
    ghost: "bg-transparent text-gray-700 hover:bg-gray-100"
  };
  
  const sizeClasses = {
    default: "px-4 py-2",
    sm: "px-2 py-1 text-sm",
    lg: "px-6 py-3 text-lg"
  };
  
  const finalClassName = `${baseClasses} ${variantClasses[variant] || variantClasses.default} ${sizeClasses[size] || sizeClasses.default} ${className}`;
  
  return (
    <button
      className={finalClassName}
      {...props}
    >
      {children}
    </button>
  );
}
