import { Prism } from "prism-react-renderer";

/**
 * prism-react-renderer ships without Java and has no grammar for our plain-English
 * pseudocode, so both are registered here (idempotent; runs on first import).
 */
const langs = Prism.languages as Record<string, unknown>;

if (!langs.java) {
  langs.java = Prism.languages.extend("clike", {
    keyword:
      /\b(?:abstract|assert|boolean|break|byte|case|catch|char|class|continue|default|do|double|else|enum|extends|final|finally|float|for|if|implements|import|instanceof|int|interface|long|new|null|package|private|protected|public|return|short|static|super|switch|this|throw|throws|try|var|void|while|true|false)\b/,
    number: /\b\d+(?:_\d+)*(?:\.\d+)?[LlFfDd]?\b/,
    operator: /[-+*/%&|^~<>=!]=?|&&|\|\||\+\+|--|>>>?=?|<<=?|\?|:/,
  });
}

if (!langs.pseudo) {
  langs.pseudo = {
    comment: /\/\/.*/,
    keyword:
      /\b(?:FUNCTION|FOR EACH|FOR|WHILE|IF|ELSE IF|ELSE|THEN|END FOR|END WHILE|END IF|END|RETURN|SET|ADD|SUBTRACT|SWAP|COMPARE|REPEAT|UNTIL|FROM|TO|IN|OF|AND|OR|NOT|PUSH|POP|INSERT|REMOVE|PRINT|CALL|BREAK|CONTINUE)\b/,
    function: /\b[a-z]\w*(?=\()/,
    number: /-?\b\d+(?:\.\d+)?\b/,
    operator: /[-+*/%<>=!]=?/,
    punctuation: /[()[\]{},.;]/,
  };
}
