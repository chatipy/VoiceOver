using System;
using System.Diagnostics;
using System.IO;
using System.Net.Sockets;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Threading;

[assembly: AssemblyTitle("Voice Cloning Studio")]
[assembly: AssemblyDescription("Voice Cloning Studio - Local Neural TTS & Voice Cloner")]
[assembly: AssemblyCompany("VoiceOver Studio")]
[assembly: AssemblyProduct("Voice Cloning Studio")]
[assembly: AssemblyCopyright("Copyright © 2026 VoiceOver Studio")]
[assembly: AssemblyVersion("2.1.0.0")]
[assembly: AssemblyFileVersion("2.1.0.0")]
[assembly: ComVisible(false)]

namespace VoiceCloningStudioLauncher
{
    class Program
    {
        static bool IsPortListening(int port)
        {
            try
            {
                using (var client = new TcpClient())
                {
                    var result = client.BeginConnect("127.0.0.1", port, null, null);
                    bool success = result.AsyncWaitHandle.WaitOne(400);
                    if (success && client.Connected)
                    {
                        client.EndConnect(result);
                        return true;
                    }
                    return false;
                }
            }
            catch
            {
                return false;
            }
        }

        [STAThread]
        static void Main(string[] args)
        {
            string appDir = @"E:\VoiceOver";
            string pythonw = @"C:\Users\ACER\AppData\Local\Programs\Python\Python314\pythonw.exe";
            string studioScript = Path.Combine(appDir, "studio_app.py");

            if (!File.Exists(pythonw))
            {
                pythonw = "pythonw.exe";
            }

            // 1. If backend server is not running on port 7860, start it silently
            if (!IsPortListening(7860))
            {
                var startInfo = new ProcessStartInfo
                {
                    FileName = pythonw,
                    Arguments = "\"" + studioScript + "\"",
                    WorkingDirectory = appDir,
                    CreateNoWindow = true,
                    UseShellExecute = false,
                    WindowStyle = ProcessWindowStyle.Hidden
                };
                try
                {
                    Process.Start(startInfo);
                }
                catch { }

                // Wait up to 3 seconds for server startup
                for (int i = 0; i < 15; i++)
                {
                    Thread.Sleep(200);
                    if (IsPortListening(7860)) break;
                }
            }

            // 2. Launch Dedicated Standalone Desktop Window via Edge App Mode
            string edgePath = @"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe";
            if (!File.Exists(edgePath))
            {
                edgePath = @"C:\Program Files\Microsoft\Edge\Application\msedge.exe";
            }

            if (File.Exists(edgePath))
            {
                var edgeInfo = new ProcessStartInfo
                {
                    FileName = edgePath,
                    Arguments = "--app=\"http://localhost:7860/\" --app-id=\"voice-cloning-studio\" --window-size=1360,880",
                    UseShellExecute = true
                };
                try
                {
                    Process.Start(edgeInfo);
                    return;
                }
                catch { }
            }

            // 3. Fallback: Open in default browser
            try
            {
                Process.Start("http://localhost:7860/");
            }
            catch { }
        }
    }
}
