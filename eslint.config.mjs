// Includes an ESLint 10 recommended rule snapshot, overridden by the original rules.
export default [
	{
		"files": [
			"**/*.{jsx,jsxinc}"
		],
		"languageOptions": {
			"ecmaVersion": 3,
			"sourceType": "script",
			"globals": {
				"$": "readonly",
				"alert": "readonly",
				"app": "readonly",
				"File": "readonly",
				"Folder": "readonly",
				"ScriptLanguage": "readonly",
				"system": "readonly",
				"Window": "readonly"
			}
		},
		"rules": {
			"constructor-super": "error",
			"for-direction": "error",
			"getter-return": "error",
			"no-async-promise-executor": "error",
			"no-case-declarations": "error",
			"no-class-assign": "error",
			"no-compare-neg-zero": "error",
			"no-cond-assign": [
				"error",
				"except-parens"
			],
			"no-const-assign": "error",
			"no-constant-binary-expression": "error",
			"no-constant-condition": "error",
			"no-control-regex": "off",
			"no-debugger": "error",
			"no-delete-var": "error",
			"no-dupe-args": "error",
			"no-dupe-class-members": "error",
			"no-dupe-else-if": "error",
			"no-dupe-keys": "error",
			"no-duplicate-case": "error",
			"no-empty": [
				"error",
				{
					"allowEmptyCatch": true
				}
			],
			"no-empty-character-class": "error",
			"no-empty-pattern": "error",
			"no-empty-static-block": "error",
			"no-ex-assign": "error",
			"no-extra-boolean-cast": [
				"error",
				{
					"enforceForLogicalOperands": true
				}
			],
			"no-fallthrough": "error",
			"no-func-assign": "error",
			"no-global-assign": "error",
			"no-import-assign": "error",
			"no-invalid-regexp": "error",
			"no-irregular-whitespace": "off",
			"no-loss-of-precision": "error",
			"no-misleading-character-class": "error",
			"no-new-native-nonconstructor": "error",
			"no-nonoctal-decimal-escape": "error",
			"no-obj-calls": "error",
			"no-octal": "error",
			"no-prototype-builtins": "error",
			"no-redeclare": "error",
			"no-regex-spaces": "off",
			"no-self-assign": "error",
			"no-setter-return": "error",
			"no-shadow-restricted-names": "error",
			"no-sparse-arrays": "error",
			"no-this-before-super": "error",
			"no-unassigned-vars": "error",
			"no-undef": "off",
			"no-unexpected-multiline": "error",
			"no-unreachable": "error",
			"no-unsafe-finally": "error",
			"no-unsafe-negation": "error",
			"no-unsafe-optional-chaining": "error",
			"no-unused-labels": "error",
			"no-unused-private-class-members": "error",
			"no-unused-vars": [
				"error",
				{
					"vars": "all",
					"args": "after-used",
					"argsIgnorePattern": "^_",
					"caughtErrors": "none"
				}
			],
			"no-useless-assignment": "error",
			"no-useless-backreference": "error",
			"no-useless-catch": "error",
			"no-useless-escape": "warn",
			"no-with": "error",
			"preserve-caught-error": "error",
			"require-yield": "error",
			"use-isnan": "error",
			"valid-typeof": "error",
			"no-extra-parens": "off",
			"no-extra-semi": "error",
			"no-inner-declarations": [
				"error",
				"functions"
			],
			"valid-jsdoc": "off",
			"array-bracket-spacing": [
				"warn",
				"always"
			],
			"array-callback-return": "error",
			"block-scoped-var": "error",
			"camelcase": "error",
			"consistent-return": "error",
			"curly": [
				"warn",
				"multi-or-nest",
				"consistent"
			],
			"default-case": "off",
			"dot-location": [
				"warn",
				"property"
			],
			"dot-notation": [
				"error",
				{
					"allowKeywords": true
				}
			],
			"eqeqeq": [
				"error",
				"always",
				{
					"null": "never"
				}
			],
			"guard-for-in": "error",
			"no-caller": "error",
			"no-div-regex": "error",
			"no-else-return": "error",
			"no-empty-function": "error",
			"no-eq-null": "off",
			"no-eval": "error",
			"no-extend-native": "error",
			"no-extra-bind": "error",
			"no-extra-label": "error",
			"no-floating-decimal": "error",
			"no-implicit-coercion": [
				"error",
				{
					"number": false,
					"allow": [
						"!!"
					]
				}
			],
			"no-implicit-globals": "off",
			"no-implied-eval": "error",
			"no-invalid-this": "error",
			"no-iterator": "off",
			"no-labels": "error",
			"no-lone-blocks": "error",
			"no-loop-func": "error",
			"no-magic-numbers": "off",
			"no-multi-spaces": "off",
			"no-multi-str": "error",
			"no-new-func": "error",
			"no-new-wrappers": "error",
			"no-new": "error",
			"no-octal-escape": "error",
			"no-param-reassign": "off",
			"no-proto": "off",
			"no-return-assign": "error",
			"no-script-url": "error",
			"no-self-compare": "error",
			"no-sequences": "error",
			"no-throw-literal": "error",
			"no-unmodified-loop-condition": "error",
			"no-unused-expressions": "error",
			"no-useless-call": "error",
			"no-useless-concat": "error",
			"no-void": "error",
			"wrap-iife": "error",
			"yoda": [
				"warn",
				"never"
			],
			"strict": "off",
			"init-declarations": "off",
			"no-catch-shadow": "error",
			"no-label-var": "error",
			"no-shadow": [
				"warn",
				{
					"builtinGlobals": false,
					"hoist": "functions",
					"allow": [
						"i",
						"j",
						"n"
					]
				}
			],
			"no-undef-init": "error",
			"no-use-before-define": [
				"error",
				{
					"functions": false,
					"classes": false
				}
			],
			"global-require": "error",
			"no-mixed-requires": "warn",
			"no-new-require": "error",
			"block-spacing": "off",
			"brace-style": [
				"warn",
				"1tbs",
				{
					"allowSingleLine": true
				}
			],
			"comma-dangle": [
				"off",
				"only-multiline"
			],
			"computed-property-spacing": [
				"warn",
				"never"
			],
			"consistent-this": [
				"warn",
				"self"
			],
			"eol-last": [
				"warn",
				"unix"
			],
			"func-call-spacing": [
				"warn",
				"never"
			],
			"func-names": "off",
			"func-style": "off",
			"id-length": "off",
			"id-match": "off",
			"keyword-spacing": [
				"warn",
				{
					"before": true,
					"after": true
				}
			],
			"linebreak-style": [
				"error",
				"unix"
			],
			"lines-around-comment": "off",
			"max-depth": [
				"error",
				{
					"max": 5
				}
			],
			"max-len": [
				"warn",
				{
					"code": 120,
					"tabWidth": 4,
					"ignoreComments": true,
					"ignoreUrls": true,
					"ignoreRegExpLiterals": true,
					"ignorePattern": "\\.add\\('|\\.helpTip|new Window\\(|log\\("
				}
			],
			"max-lines": "off",
			"max-nested-callbacks": [
				"warn",
				2
			],
			"max-params": "off",
			"max-statements-per-line": [
				"warn",
				{
					"max": 4
				}
			],
			"max-statements": "off",
			"multiline-ternary": "off",
			"new-cap": [
				"warn",
				{
					"newIsCap": true,
					"capIsNew": false,
					"capIsNewExceptions": [
						"File",
						"Folder"
					],
					"properties": true
				}
			],
			"new-parens": "warn",
			"newline-per-chained-call": [
				"warn",
				{
					"ignoreChainWithDepth": 3
				}
			],
			"no-array-constructor": "error",
			"no-bitwise": "off",
			"no-continue": "off",
			"no-lonely-if": "error",
			"no-mixed-operators": [
				"warn",
				{
					"groups": [
						[
							"&",
							"|",
							"^",
							"~",
							"<<",
							">>",
							">>>",
							"&&",
							"||"
						],
						[
							"in",
							"instanceof"
						]
					]
				}
			],
			"no-mixed-spaces-and-tabs": [
				"error",
				"smart-tabs"
			],
			"no-multiple-empty-lines": [
				"warn",
				{
					"max": 2
				}
			],
			"no-negated-condition": "warn",
			"no-nested-ternary": "off",
			"no-new-object": "error",
			"no-plusplus": "off",
			"no-tabs": "off",
			"no-trailing-spaces": "error",
			"no-underscore-dangle": [
				"off",
				{
					"allowAfterThis": true,
					"allowAfterSuper": true
				}
			],
			"no-unneeded-ternary": "error",
			"no-whitespace-before-property": "warn",
			"one-var-declaration-per-line": "off",
			"one-var": [
				"warn",
				{
					"initialized": "never",
					"uninitialized": "always"
				}
			],
			"operator-assignment": [
				"warn",
				"always"
			],
			"operator-linebreak": [
				"warn",
				"before"
			],
			"padded-blocks": [
				"warn",
				"never"
			],
			"quote-props": [
				"warn",
				"consistent-as-needed"
			],
			"quotes": [
				"warn",
				"single",
				{
					"avoidEscape": true,
					"allowTemplateLiterals": false
				}
			],
			"radix": "error",
			"require-jsdoc": "off",
			"semi": [
				"error",
				"always"
			],
			"space-before-blocks": [
				"warn",
				"always"
			],
			"space-before-function-paren": [
				"warn",
				{
					"anonymous": "always",
					"named": "never"
				}
			],
			"space-in-parens": [
				"warn",
				"never"
			],
			"space-infix-ops": "warn",
			"space-unary-ops": [
				"warn",
				{
					"words": true,
					"nonwords": false
				}
			],
			"unicode-bom": [
				"error",
				"never"
			]
		}
	}
];
