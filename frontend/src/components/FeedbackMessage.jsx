import Alert from "./common/Alert.jsx";

export default function FeedbackMessage({ children, variant = "error" }) {
  return <Alert variant={variant === "success" ? "success" : "error"}>{children}</Alert>;
}
