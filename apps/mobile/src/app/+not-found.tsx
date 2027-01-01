import { Redirect } from "expo-router";

/** An address we don't have, like a sign-in's return opened from somewhere else, goes to Today. */
export default function Lost() {
  return <Redirect href="/" />;
}
