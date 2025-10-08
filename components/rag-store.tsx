"use client";

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Database, FileText, Loader2, Trash2, X, CheckSquare, Square } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface DocumentSource {
  type: "text" | "website" | "file";
  name: string;
  chunks: number;
  timestamp: string;
  id: string; // Unique identifier for the document
}

interface RagStoreData {
  totalDocuments: number;
  totalChunks: number;
  sources: DocumentSource[];
}

export function RagStore() {
  const [storeData, setStoreData] = useState<RagStoreData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isDeletingDocument, setIsDeletingDocument] = useState<string | null>(null);
  const [selectedDocuments, setSelectedDocuments] = useState<Set<string>>(new Set());
  const { toast } = useToast();

  const fetchStoreData = async () => {
    try {
      const response = await fetch("/api/rag-store");
      if (response.ok) {
        const data = await response.json();
        
        // If no data from Qdrant, try to get from localStorage
        if (data.totalDocuments === 0) {
          const localData = localStorage.getItem("rag-store-data");
          console.log("Local storage data:", localData);
          if (localData) {
            const parsedData = JSON.parse(localData);
            console.log("Parsed local data:", parsedData);
            // Convert localStorage format to component format
            const formattedData = {
              totalDocuments: parsedData.documents || 0,
              totalChunks: parsedData.chunks || 0,
              sources: parsedData.sources?.map((source: any) => ({
                ...source,
                id: source.id || source.name // Ensure id exists
              })) || []
            };
            console.log("Formatted data for display:", formattedData);
            setStoreData(formattedData);
          } else {
            console.log("No local data found, setting empty data");
            setStoreData(data);
          }
        } else {
          // Merge Qdrant data with localStorage data for document IDs
          const localData = localStorage.getItem("rag-store-data");
          if (localData) {
            const parsedLocalData = JSON.parse(localData);
            const enhancedSources = data.sources.map((source: any) => {
              const localSource = parsedLocalData.sources?.find((ls: any) => ls.name === source.name);
              return {
                ...source,
                id: localSource?.id || source.name,
                timestamp: localSource?.timestamp || source.timestamp
              };
            });
            setStoreData({
              ...data,
              sources: enhancedSources
            });
          } else {
            setStoreData(data);
          }
        }
      }
    } catch (error) {
      console.error("Failed to fetch RAG store data:", error);
      // Fallback to localStorage if API fails
      const localData = localStorage.getItem("rag-store-data");
      if (localData) {
        const parsedData = JSON.parse(localData);
        const formattedData = {
          totalDocuments: parsedData.documents || 0,
          totalChunks: parsedData.chunks || 0,
          sources: parsedData.sources?.map((source: any) => ({
            ...source,
            id: source.id || source.name
          })) || []
        };
        setStoreData(formattedData);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteAll = async () => {
    setIsDeleting(true);
    try {
      const apiKey = localStorage.getItem("rag-api-key");
      if (!apiKey) {
        toast({
          title: "Error",
          description: "Gemini API key not found. Please configure it first.",
          variant: "destructive",
        });
        return;
      }

      const response = await fetch("/api/delete-index", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ apiKey }),
      });

      if (response.ok) {
        toast({
          title: "Success",
          description: "All indexed data has been deleted successfully.",
        });
        setSelectedDocuments(new Set());
        
        // Clear localStorage as well
        localStorage.removeItem("rag-store-data");
        window.dispatchEvent(new Event('rag-store-updated'));
        
        await fetchStoreData();
      } else {
        throw new Error("Failed to delete indexed data");
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete indexed data. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDeleteDocument = async (documentId: string) => {
    setIsDeletingDocument(documentId);
    try {
      const apiKey = localStorage.getItem("rag-api-key");
      if (!apiKey) {
        toast({
          title: "Error",
          description: "Gemini API key not found. Please configure it first.",
          variant: "destructive",
        });
        return;
      }

      const response = await fetch("/api/delete-document", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ apiKey, documentId }),
      });

      if (response.ok) {
        toast({
          title: "Success",
          description: "Document deleted successfully.",
        });
        // Remove from selected documents if it was selected
        const newSelected = new Set(selectedDocuments);
        newSelected.delete(documentId);
        setSelectedDocuments(newSelected);
        
        // Update localStorage
        const ragData = JSON.parse(
          localStorage.getItem("rag-store-data") || '{"documents": 0, "chunks": 0, "sources": []}'
        );
        const sourceIndex = ragData.sources.findIndex((s: any) => s.id === documentId);
        if (sourceIndex !== -1) {
          const removedSource = ragData.sources.splice(sourceIndex, 1)[0];
          ragData.documents = Math.max(0, ragData.documents - 1);
          ragData.chunks = Math.max(0, ragData.chunks - removedSource.chunks);
          localStorage.setItem("rag-store-data", JSON.stringify(ragData));
        }
        
        window.dispatchEvent(new Event('rag-store-updated'));
        await fetchStoreData();
      } else {
        throw new Error("Failed to delete document");
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete document. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsDeletingDocument(null);
    }
  };

  const handleDeleteSelected = async () => {
    if (selectedDocuments.size === 0) return;

    setIsDeleting(true);
    try {
      const apiKey = localStorage.getItem("rag-api-key");
      if (!apiKey) {
        toast({
          title: "Error",
          description: "Gemini API key not found. Please configure it first.",
          variant: "destructive",
        });
        return;
      }

      // Delete selected documents in parallel
      const deletePromises = Array.from(selectedDocuments).map(documentId =>
        fetch("/api/delete-document", {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ apiKey, documentId }),
        })
      );

      const results = await Promise.allSettled(deletePromises);
      const failedCount = results.filter(result => result.status === 'rejected').length;
      
      if (failedCount === 0) {
        toast({
          title: "Success",
          description: `${selectedDocuments.size} documents deleted successfully.`,
        });
      } else {
        toast({
          title: "Partial Success",
          description: `${selectedDocuments.size - failedCount} documents deleted. ${failedCount} failed.`,
          variant: "destructive",
        });
      }

      // Update localStorage
      const ragData = JSON.parse(
        localStorage.getItem("rag-store-data") || '{"documents": 0, "chunks": 0, "sources": []}'
      );
      
      Array.from(selectedDocuments).forEach(documentId => {
        const sourceIndex = ragData.sources.findIndex((s: any) => s.id === documentId);
        if (sourceIndex !== -1) {
          const removedSource = ragData.sources.splice(sourceIndex, 1)[0];
          ragData.documents = Math.max(0, ragData.documents - 1);
          ragData.chunks = Math.max(0, ragData.chunks - removedSource.chunks);
        }
      });
      
      localStorage.setItem("rag-store-data", JSON.stringify(ragData));
      setSelectedDocuments(new Set());
      
      window.dispatchEvent(new Event('rag-store-updated'));
      await fetchStoreData();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete selected documents. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleToggleDocument = (documentId: string) => {
    const newSelected = new Set(selectedDocuments);
    if (newSelected.has(documentId)) {
      newSelected.delete(documentId);
    } else {
      newSelected.add(documentId);
    }
    setSelectedDocuments(newSelected);
  };

  const handleSelectAll = () => {
    if (!storeData) return;
    
    if (selectedDocuments.size === storeData.sources.length) {
      // Deselect all
      setSelectedDocuments(new Set());
    } else {
      // Select all
      setSelectedDocuments(new Set(storeData.sources.map(source => source.id)));
    }
  };

  useEffect(() => {
    fetchStoreData();
    const interval = setInterval(fetchStoreData, 5000); // Check every 5 seconds
    return () => clearInterval(interval);
  }, []);

  // Listen for storage changes (when documents are added)
  useEffect(() => {
    const handleStorageChange = () => {
      fetchStoreData();
    };

    window.addEventListener('storage', handleStorageChange);
    
    // Custom event for same-tab updates
    window.addEventListener('rag-store-updated', handleStorageChange);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('rag-store-updated', handleStorageChange);
    };
  }, []);

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            RAG Store
          </CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Database className="h-5 w-5" />
          RAG Store
        </CardTitle>
        <CardDescription>
          Overview of indexed data in your vector database
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {storeData ? (
          <>
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center p-3 bg-muted rounded-lg">
                <div className="text-2xl font-bold">
                  {storeData.totalDocuments}
                </div>
                <div className="text-sm text-muted-foreground">Documents</div>
              </div>
              <div className="text-center p-3 bg-muted rounded-lg">
                <div className="text-2xl font-bold">
                  {storeData.totalChunks}
                </div>
                <div className="text-sm text-muted-foreground">Chunks</div>
              </div>
            </div>

            {storeData.totalDocuments > 0 && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="destructive"
                    size="sm"
                    className="w-full"
                    disabled={isDeleting}
                  >
                    {isDeleting ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Deleting...
                      </>
                    ) : (
                      <>
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete All Indexed Data
                      </>
                    )}
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This action cannot be undone. This will permanently delete
                      all indexed documents and chunks from your vector
                      database.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={handleDeleteAll}
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                      Delete All Data
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-medium">Indexed Documents</h4>
                {storeData.sources.length > 0 && (
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleSelectAll}
                      className="h-7 text-xs"
                    >
                      {selectedDocuments.size === storeData.sources.length ? (
                        <>
                          <Square className="h-3 w-3 mr-1" />
                          Deselect All
                        </>
                      ) : (
                        <>
                          <CheckSquare className="h-3 w-3 mr-1" />
                          Select All
                        </>
                      )}
                    </Button>
                  </div>
                )}
              </div>

              {selectedDocuments.size > 0 && (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="destructive"
                      size="sm"
                      className="w-full"
                      disabled={isDeleting}
                    >
                      {isDeleting ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Deleting...
                        </>
                      ) : (
                        <>
                          <Trash2 className="h-4 w-4 mr-2" />
                          Delete Selected ({selectedDocuments.size})
                        </>
                      )}
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete Selected Documents?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This will permanently delete {selectedDocuments.size} selected document(s) 
                        and all their associated chunks from your vector database. This action cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={handleDeleteSelected}
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      >
                        Delete Selected
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}

              {storeData.sources.length > 0 ? (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {storeData.sources.map((source) => (
                    <div
                      key={source.id}
                      className={`flex items-center gap-3 p-3 rounded-lg border transition-all ${
                        selectedDocuments.has(source.id)
                          ? "bg-primary/10 border-primary/30"
                          : "bg-muted hover:bg-muted/80"
                      }`}
                    >
                      <Checkbox
                        checked={selectedDocuments.has(source.id)}
                        onCheckedChange={() => handleToggleDocument(source.id)}
                        className="data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                      />
                      
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <FileText className="h-4 w-4 shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium truncate" title={source.name}>
                            {source.name}
                          </div>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <Badge variant="secondary" className="text-xs">
                              {source.type}
                            </Badge>
                            <span>{source.chunks} chunks</span>
                            <span>•</span>
                            <span>{new Date(source.timestamp).toLocaleDateString()}</span>
                          </div>
                        </div>
                      </div>

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteDocument(source.id)}
                        disabled={isDeletingDocument === source.id}
                        className="h-8 w-8 p-0 hover:bg-destructive/10 hover:text-destructive"
                      >
                        {isDeletingDocument === source.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <X className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-8">
                  No documents indexed yet. Upload some documents to get started.
                </p>
              )}
            </div>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            Unable to load store data
          </p>
        )}
      </CardContent>
    </Card>
  );
}
