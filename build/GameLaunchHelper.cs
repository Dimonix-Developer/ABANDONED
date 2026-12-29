using System;
using System.Diagnostics;
using System.IO;
using System.Windows.Forms;

internal static class GameLaunchHelper
{
    [STAThread]
    private static void Main()
    {
        string folder = AppDomain.CurrentDomain.BaseDirectory;
        string game = Path.Combine(folder, "ABANDONED.exe");
        if (!File.Exists(game))
        {
            MessageBox.Show("Не найден ABANDONED.exe. Распакуйте весь архив в одну папку и повторите запуск.",
                "UCHI Game Launch Helper · Xbox Edition",
                MessageBoxButtons.OK, MessageBoxIcon.Error);
            return;
        }

        try
        {
            Process.Start(new ProcessStartInfo
            {
                FileName = game,
                WorkingDirectory = folder,
                UseShellExecute = true
            });
        }
        catch (Exception ex)
        {
            MessageBox.Show("Не удалось запустить ABANDONED:\n" + ex.Message,
                "UCHI Game Launch Helper · Xbox Edition",
                MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
    }
}
