/** True when `error` is a DOMException (an Error in every runtime) of the given name. */
export function errorNamed(error: unknown, name: string): boolean {
    return error instanceof Error && error.name === name;
}
