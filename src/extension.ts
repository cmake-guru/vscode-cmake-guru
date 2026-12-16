import * as lc from "vscode-languageclient/node";
import * as vscode from "vscode";

let client: lc.LanguageClient | undefined;

async function getServer(): Promise<string | undefined> {
    const config = vscode.workspace.getConfiguration("cmake-guru");
    const configuredPath = config.get<string>("server.path");
    const envPath = process.env.CMAKE_GURU;
    const cmake_guru_command = configuredPath || envPath;
    if (cmake_guru_command) {
        return cmake_guru_command;
    }

    await vscode.window.showErrorMessage(
        "cmake-guru executable is not found. " +
        "Configure cmakeGuru.server.path or add it to PATH" +
        "Check `https://github.com/cmake-guru/cmake-guru` for instructions how to build or install."
    );

    return undefined;
}

export async function activate(context: vscode.ExtensionContext) {
    const outputChannel = vscode.window.createOutputChannel(
        "CMake Guru LSP",
        { log: true }
    );

    let serverPath = await getServer();
    if (!serverPath) {
        return;
    }

    const newEnv = { ...process.env };

    const config = vscode.workspace.getConfiguration("cmake-guru");
    const enableLinter = config.get<boolean>("enableLinting");
    const run: lc.Executable = {
        command: serverPath,
        args: [
            ...(enableLinter ? ["--enable-linter"] : []),
        ],
        options: { env: newEnv },
    };

    const serverOptions = {
        run,
        debug: run,
    };

    const clientOptions: lc.LanguageClientOptions = {
        documentSelector: [
            { scheme: "file", language: "cmake" }
        ],
        outputChannel
    };

    client = new lc.LanguageClient(
        "cmakeGuru",
        "CMake Guru",
        serverOptions,
        clientOptions
    );

    context.subscriptions.push(client);

    client.start().catch(error => {
        outputChannel.appendLine(
            `LSP initialization failed: ${error.stack ?? error}`
        );
        outputChannel.show(true);
    });
}

export async function deactivate() {
    return client?.stop();
}
