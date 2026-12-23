export function wordCount(...strs: (string | null | undefined)[]): number {
    let sum = 0;
    for (const str of strs) {
        if (!!str) {
            sum += str.split(" ").length;
        }
    }
    return sum;
}

